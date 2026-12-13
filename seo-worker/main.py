from __future__ import annotations

import asyncio
import ipaddress
import json
import os
import re
import secrets
import socket
import sqlite3
import threading
import time
import uuid
import xml.etree.ElementTree as ET
from collections import Counter, deque
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse

WORKER_SECRET = os.getenv("SEO_WORKER_SECRET", "").strip()
DATABASE_PATH = os.getenv("SEO_WORKER_DATABASE", "/data/seo_jobs.sqlite3")
USER_AGENT = "SerplockSEOAuditBot/1.0 (+https://serplock.vercel.app/)"
MAX_PAGES = 250
MAX_DEPTH = 5
MAX_BODY_BYTES = 1_000_000
REQUEST_TIMEOUT = (4, 10)
REQUEST_DELAY = max(0.5, min(float(os.getenv("SEO_CRAWL_DELAY_SECONDS", "1.0")), 5.0))
DB_LOCK = threading.RLock()
PIN = threading.local()
_ORIGINAL_GETADDRINFO = socket.getaddrinfo


def _pinned_getaddrinfo(host: Any, port: Any, *args: Any, **kwargs: Any):
    pinned_host = getattr(PIN, "host", None)
    pinned_ip = getattr(PIN, "ip", None)
    if pinned_host and pinned_ip and str(host).lower() == pinned_host.lower():
        return _ORIGINAL_GETADDRINFO(pinned_ip, port, *args, **kwargs)
    return _ORIGINAL_GETADDRINFO(host, port, *args, **kwargs)


socket.getaddrinfo = _pinned_getaddrinfo


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DATABASE_PATH) or ".", exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH, timeout=20)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def db() -> sqlite3.Connection:
    with DB_LOCK:
        conn = get_connection()
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()


def init_db() -> None:
    with db() as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS seo_jobs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          project_id TEXT NOT NULL,
          start_url TEXT NOT NULL,
          status TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          progress_json TEXT NOT NULL,
          result_json TEXT,
          error TEXT,
          cancel_requested INTEGER NOT NULL DEFAULT 0,
          max_pages INTEGER NOT NULL DEFAULT 100,
          max_depth INTEGER NOT NULL DEFAULT 3
        )
        """)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(seo_jobs)")}
        if "max_pages" not in columns:
            conn.execute("ALTER TABLE seo_jobs ADD COLUMN max_pages INTEGER NOT NULL DEFAULT 100")
        if "max_depth" not in columns:
            conn.execute("ALTER TABLE seo_jobs ADD COLUMN max_depth INTEGER NOT NULL DEFAULT 3")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_seo_jobs_owner ON seo_jobs(user_id, project_id, created_at)")
        cutoff = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        conn.execute("DELETE FROM seo_jobs WHERE created_at < ?", (cutoff,))
        conn.execute("UPDATE seo_jobs SET status='Queued', updated_at=? WHERE status='Processing'", (now_iso(),))


def verify_auth(secret: str | None, user_id_header: str | None, body_user_id: str | None = None) -> str:
    if not WORKER_SECRET or len(WORKER_SECRET) < 32:
        raise HTTPException(status_code=503, detail="SEO worker secret is not configured.")
    if not secret or not secrets.compare_digest(secret, WORKER_SECRET):
        raise HTTPException(status_code=401, detail="SEO worker authentication failed.")
    user_id = (user_id_header or "").strip()
    if not user_id or len(user_id) > 128:
        raise HTTPException(status_code=401, detail="A valid server-supplied user ID is required.")
    if body_user_id is not None and body_user_id != user_id:
        raise HTTPException(status_code=403, detail="Worker user scope mismatch.")
    return user_id


def validate_url(value: str) -> str:
    if not isinstance(value, str) or len(value) > 2048:
        raise ValueError("Invalid URL.")
    parsed = urlsplit(value.strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Only absolute HTTP and HTTPS URLs are accepted.")
    if parsed.username or parsed.password:
        raise ValueError("URLs containing credentials are not allowed.")
    hostname = parsed.hostname.rstrip(".").lower()
    if hostname in ("localhost", "metadata.google.internal") or hostname.endswith((".localhost", ".local", ".internal", ".test", ".invalid")):
        raise ValueError("Local and internal hostnames are not allowed.")
    try:
        ipaddress.ip_address(hostname)
        raise ValueError("Direct IP addresses are not allowed.")
    except ValueError as exc:
        if str(exc) == "Direct IP addresses are not allowed.":
            raise
    if parsed.port and parsed.port not in (80, 443):
        raise ValueError("Only standard HTTP and HTTPS ports are supported.")
    path = parsed.path or "/"
    return urlunsplit((parsed.scheme.lower(), parsed.netloc.lower(), path, parsed.query, ""))


def resolve_public_ip(hostname: str) -> str:
    try:
        results = _ORIGINAL_GETADDRINFO(hostname, None, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ValueError("Could not resolve website hostname.") from exc
    ips = []
    for row in results:
        address = row[4][0].split("%", 1)[0]
        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            continue
        if not ip.is_global:
            raise ValueError("The website resolves to a private, local or reserved IP address; request blocked.")
        ips.append(address)
    if not ips:
        raise ValueError("No public IP address found for website.")
    return ips[0]


def safe_get(url: str, max_redirects: int = 8) -> tuple[requests.Response, list[str]]:
    current = validate_url(url)
    initial_netloc = urlsplit(current).netloc.lower()
    chain: list[str] = []
    session = requests.Session()
    session.trust_env = False
    try:
        for _ in range(max_redirects + 1):
            parts = urlsplit(current)
            ip = resolve_public_ip(parts.hostname or "")
            PIN.host = (parts.hostname or "").lower()
            PIN.ip = ip
            try:
                response = session.get(
                    current,
                    headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml,application/xml,text/xml,*/*;q=0.5"},
                    timeout=REQUEST_TIMEOUT,
                    allow_redirects=False,
                    stream=True,
                )
            finally:
                PIN.host = None
                PIN.ip = None

            body = bytearray()
            response_started = time.monotonic()
            for chunk in response.iter_content(chunk_size=65536):
                if not chunk:
                    continue
                body.extend(chunk)
                if time.monotonic() - response_started > 20:
                    response.close()
                    raise ValueError("Page response exceeded the 20-second total transfer limit.")
                if len(body) > MAX_BODY_BYTES:
                    response.close()
                    raise ValueError("Response exceeds the 1 MB per-page crawl limit.")
            response._content = bytes(body)
            response._content_consumed = True

            if response.status_code in (301, 302, 303, 307, 308):
                location = response.headers.get("Location")
                if not location:
                    return response, chain
                next_url = validate_url(urljoin(current, location))
                if urlsplit(next_url).netloc.lower() != initial_netloc:
                    response.close()
                    raise ValueError("Cross-origin redirects are blocked; start the crawl at the canonical host.")
                chain.append(current)
                response.close()
                if next_url in chain:
                    raise ValueError("Redirect loop detected.")
                current = next_url
                continue
            return response, chain
        raise ValueError("Too many redirects.")
    finally:
        session.close()


def normalise_url(value: str) -> str:
    parts = urlsplit(value)
    path = parts.path or "/"
    # Drop fragments; keep query strings because they can identify distinct pages.
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, parts.query, ""))


def parse_robots(origin: str) -> tuple[RobotFileParser | None, list[str]]:
    robots_url = origin.rstrip("/") + "/robots.txt"
    try:
        response, _ = safe_get(robots_url, max_redirects=3)
        if response.status_code >= 400:
            return None, []
        lines = response.text[:200_000].splitlines()
        parser = RobotFileParser()
        parser.set_url(robots_url)
        parser.parse(lines)
        sitemaps = []
        for line in lines:
            if line.lower().startswith("sitemap:"):
                value = line.split(":", 1)[1].strip()
                if value:
                    sitemaps.append(validate_url(urljoin(robots_url, value)))
        return parser, sitemaps
    except Exception:
        return None, []


def discover_sitemap(origin: str, robots_sitemaps: list[str]) -> list[str]:
    candidates = list(robots_sitemaps)
    candidates.extend([origin.rstrip("/") + "/sitemap.xml", origin.rstrip("/") + "/sitemap_index.xml"])
    found: list[str] = []
    seen: set[str] = set()
    origin_netloc = urlsplit(origin).netloc.lower()
    queue = deque([
        item for item in candidates[:10]
        if urlsplit(item).netloc.lower() == origin_netloc
    ])
    while queue and len(seen) < 20:
        sitemap = queue.popleft()
        if sitemap in seen:
            continue
        seen.add(sitemap)
        try:
            response, _ = safe_get(sitemap, max_redirects=4)
            if response.status_code >= 400:
                continue
            root = ET.fromstring(response.content)
            tag = root.tag.lower()
            for element in root.iter():
                if element.tag.lower().endswith("loc") and element.text:
                    loc = validate_url(element.text.strip())
                    if urlsplit(loc).netloc.lower() != origin_netloc:
                        continue
                    if tag.endswith("sitemapindex"):
                        if len(queue) + len(seen) < 20:
                            queue.append(loc)
                    else:
                        found.append(loc)
                        if len(found) >= 5000:
                            return found
        except Exception:
            continue
    return found


def text_of(node: Any) -> str:
    return " ".join(node.stripped_strings)[:1000] if node else ""


def extract_page(url: str, response: requests.Response, depth: int, redirect_chain: list[str]) -> dict[str, Any]:
    content_type = response.headers.get("Content-Type", "").lower()
    row: dict[str, Any] = {
        "url": url,
        "finalUrl": response.url,
        "status": response.status_code,
        "depth": depth,
        "contentType": content_type.split(";", 1)[0],
        "responseBytes": len(response.content),
        "responseMs": round(response.elapsed.total_seconds() * 1000, 1),
        "redirectChain": redirect_chain,
        "title": None,
        "metaDescription": None,
        "h1": [],
        "h2": [],
        "canonical": None,
        "robots": None,
        "hreflang": [],
        "openGraph": {},
        "jsonLdTypes": [],
        "images": 0,
        "imagesMissingAlt": 0,
        "links": [],
        "issues": [],
    }
    if "html" not in content_type and not response.text.lstrip().lower().startswith(("<!doctype html", "<html")):
        return row

    soup = BeautifulSoup(response.content, "lxml")
    row["title"] = text_of(soup.title)
    description = soup.find("meta", attrs={"name": re.compile("^description$", re.I)})
    row["metaDescription"] = (description.get("content") or "").strip() if description else None
    row["h1"] = [text_of(node) for node in soup.find_all("h1")[:20]]
    row["h2"] = [text_of(node) for node in soup.find_all("h2")[:100]]

    canonical = soup.find("link", attrs={"rel": re.compile(r"(?:^|\s)canonical(?:\s|$)", re.I)})
    if canonical and canonical.get("href"):
        row["canonical"] = urljoin(response.url, canonical.get("href"))
    robots = soup.find("meta", attrs={"name": re.compile(r"^(robots|googlebot)$", re.I)})
    if robots:
        row["robots"] = robots.get("content") or ""
    row["hreflang"] = [
        {"language": str(node.get("hreflang") or ""), "href": urljoin(response.url, str(node.get("href") or ""))}
        for node in soup.find_all("link", attrs={"hreflang": True, "href": True})[:100]
    ]
    row["openGraph"] = {
        str(node.get("property")): str(node.get("content"))
        for node in soup.find_all("meta", attrs={"property": re.compile("^og:", re.I), "content": True})[:50]
    }

    schema_types = set()
    for node in soup.find_all("script", attrs={"type": re.compile("application/ld\+json", re.I)})[:50]:
        try:
            parsed = json.loads(node.string or node.get_text() or "")
            stack = [parsed]
            while stack:
                item = stack.pop()
                if isinstance(item, list):
                    stack.extend(item)
                elif isinstance(item, dict):
                    value = item.get("@type")
                    if isinstance(value, str):
                        schema_types.add(value)
                    elif isinstance(value, list):
                        schema_types.update(x for x in value if isinstance(x, str))
                    graph = item.get("@graph")
                    if graph:
                        stack.append(graph)
        except Exception:
            row["issues"].append({"severity": "Medium", "issue": "Invalid JSON-LD"})
    row["jsonLdTypes"] = sorted(schema_types)

    images = soup.find_all("img")
    row["images"] = len(images)
    row["imagesMissingAlt"] = sum(1 for image in images if image.get("alt") is None)
    for anchor in soup.find_all("a", href=True)[:5000]:
        href = str(anchor.get("href") or "").strip()
        if not href or href.startswith("#") or href.lower().startswith(("mailto:", "tel:", "javascript:", "data:")):
            continue
        absolute = urljoin(response.url, href)
        try:
            parsed = urlsplit(absolute)
            if parsed.scheme not in ("http", "https"):
                continue
            row["links"].append({
                "url": normalise_url(absolute),
                "anchor": text_of(anchor)[:300],
                "internal": parsed.netloc.lower() == urlsplit(response.url).netloc.lower(),
            })
        except Exception:
            continue

    if response.status_code >= 400:
        row["issues"].append({"severity": "High", "issue": "HTTP error " + str(response.status_code)})
    if not row["title"]:
        row["issues"].append({"severity": "High", "issue": "Missing title"})
    if not row["metaDescription"]:
        row["issues"].append({"severity": "Medium", "issue": "Missing meta description"})
    if not row["h1"]:
        row["issues"].append({"severity": "High", "issue": "Missing H1"})
    if len(row["h1"]) > 1:
        row["issues"].append({"severity": "Medium", "issue": "Multiple H1 headings"})
    if row["robots"] and re.search(r"(?:^|[,\s])noindex(?:$|[,\s])", row["robots"], re.I):
        row["issues"].append({"severity": "Critical", "issue": "Noindex directive"})
    if row["imagesMissingAlt"]:
        row["issues"].append({"severity": "Medium", "issue": "Images missing alt attributes", "count": row["imagesMissingAlt"]})
    if redirect_chain:
        row["issues"].append({"severity": "Info", "issue": "Redirect chain", "hops": len(redirect_chain)})
    return row


def job_update(job_id: str, **fields: Any) -> None:
    if not fields:
        return
    assignments = ", ".join(f"{key}=?" for key in fields)
    values = list(fields.values()) + [job_id]
    with db() as conn:
        conn.execute(f"UPDATE seo_jobs SET {assignments} WHERE id=?", values)


def is_cancelled(job_id: str) -> bool:
    with db() as conn:
        row = conn.execute("SELECT cancel_requested FROM seo_jobs WHERE id=?", (job_id,)).fetchone()
        return bool(row and row["cancel_requested"])


def crawl_job(job_id: str, start_url: str, max_pages: int, max_depth: int) -> None:
    started = time.monotonic()
    pages: list[dict[str, Any]] = []
    page_map: dict[str, dict[str, Any]] = {}
    queue: deque[tuple[str, int, str | None]] = deque([(start_url, 0, None)])
    discovered: set[str] = {normalise_url(start_url)}
    status_codes: Counter[str] = Counter()
    seen_titles: dict[str, list[str]] = {}
    seen_descriptions: dict[str, list[str]] = {}
    redirect_edges: dict[str, str] = {}
    try:
        origin_parts = urlsplit(start_url)
        origin = origin_parts.scheme + "://" + origin_parts.netloc
        robots, robots_sitemaps = parse_robots(origin)
        sitemap_urls = discover_sitemap(origin, robots_sitemaps)
        last_request = 0.0

        while queue and len(pages) < max_pages:
            if is_cancelled(job_id):
                job_update(job_id, status="Cancelled", updated_at=now_iso())
                return
            url, depth, parent = queue.popleft()
            if depth > max_depth or url in page_map:
                continue
            if robots and not robots.can_fetch(USER_AGENT, url):
                page_map[url] = {"url": url, "status": None, "depth": depth, "skipped": "Blocked by robots.txt", "links": [], "issues": [{"severity": "Info", "issue": "Blocked by robots.txt"}]}
                continue

            wait = REQUEST_DELAY - (time.monotonic() - last_request)
            if wait > 0:
                time.sleep(wait)
            last_request = time.monotonic()

            try:
                response, chain = safe_get(url)
                row = extract_page(url, response, depth, chain)
                final_url = normalise_url(response.url)
                if final_url != url:
                    redirect_edges[url] = final_url
                status_codes[str(response.status_code)] += 1
                row["parentUrl"] = parent
                pages.append(row)
                page_map[url] = row
                title = (row.get("title") or "").strip().lower()
                description = (row.get("metaDescription") or "").strip().lower()
                if title:
                    seen_titles.setdefault(title, []).append(url)
                if description:
                    seen_descriptions.setdefault(description, []).append(url)

                if depth < max_depth and row.get("status", 0) < 400:
                    for link in row.get("links", []):
                        if not link.get("internal"):
                            continue
                        next_url = normalise_url(link["url"])
                        if urlsplit(next_url).netloc.lower() != origin_parts.netloc.lower():
                            continue
                        if next_url not in discovered:
                            discovered.add(next_url)
                            queue.append((next_url, depth + 1, url))
                progress = {
                    "pagesCrawled": len(pages),
                    "pagesDiscovered": len(discovered),
                    "currentUrl": url,
                }
                job_update(job_id, status="Processing", updated_at=now_iso(), progress_json=json.dumps(progress))
            except Exception as error:
                failed = {
                    "url": url, "status": None, "depth": depth,
                    "issues": [{"severity": "High", "issue": "Fetch failed", "evidence": str(error)[:500]}],
                    "links": [],
                }
                pages.append(failed)
                page_map[url] = failed

        issues: list[dict[str, Any]] = []
        for page in pages:
            for issue in page.get("issues", []):
                issues.append({
                    **issue,
                    "url": page.get("url"),
                    "category": "Crawl",
                })
        for title, urls in seen_titles.items():
            if len(urls) > 1:
                for url in urls:
                    issues.append({"severity": "Medium", "issue": "Duplicate title", "evidence": title, "url": url, "affectedPages": urls})
        for description, urls in seen_descriptions.items():
            if len(urls) > 1:
                for url in urls:
                    issues.append({"severity": "Low", "issue": "Duplicate meta description", "evidence": description[:300], "url": url, "affectedPages": urls})

        page_urls = {normalise_url(page["url"]) for page in pages if page.get("url")}
        sitemap_not_crawled = [url for url in sitemap_urls if normalise_url(url) not in page_urls][:2000]
        crawl_not_in_sitemap = [url for url in page_urls if url not in {normalise_url(x) for x in sitemap_urls}][:2000]
        # These are candidates, not definitive orphan-page findings.
        summary = {
            "pagesCrawled": len(pages),
            "pagesDiscovered": len(discovered),
            "statusCodes": dict(status_codes),
            "issuesBySeverity": dict(Counter(item.get("severity", "Info") for item in issues)),
            "duplicateTitleGroups": sum(1 for v in seen_titles.values() if len(v) > 1),
            "duplicateDescriptionGroups": sum(1 for v in seen_descriptions.values() if len(v) > 1),
            "sitemapUrls": len(sitemap_urls),
            "sitemapNotCrawledCandidates": len(sitemap_not_crawled),
            "crawledNotInSitemapCandidates": len(crawl_not_in_sitemap),
            "elapsedSeconds": round(time.monotonic() - started, 2),
        }
        result = {
            "startUrl": start_url,
            "summary": summary,
            "pages": pages,
            "issues": issues[:10000],
            "sitemap": {
                "urls": sitemap_urls[:5000],
                "notCrawledCandidates": sitemap_not_crawled,
                "crawledNotInSitemapCandidates": crawl_not_in_sitemap,
            },
            "limitations": [
                "JavaScript rendering is not enabled in this worker.",
                "External link reachability and fragment checks are not part of this release.",
                "Sitemap mismatch lists are candidates, not proof of orphan pages.",
                "Robots rules are obeyed; blocked URLs are not fetched.",
            ],
        }
        status = "Completed" if not is_cancelled(job_id) else "Cancelled"
        job_update(
            job_id,
            status=status,
            updated_at=now_iso(),
            progress_json=json.dumps({"pagesCrawled": len(pages), "pagesDiscovered": len(discovered), "currentUrl": None}),
            result_json=json.dumps(result, ensure_ascii=False),
        )
    except Exception as error:
        job_update(job_id, status="Failed", updated_at=now_iso(), error=str(error)[:1000])


async def worker_loop() -> None:
    while True:
        job = None
        with db() as conn:
            row = conn.execute("SELECT * FROM seo_jobs WHERE status='Queued' ORDER BY created_at LIMIT 1").fetchone()
            if row:
                conn.execute("UPDATE seo_jobs SET status='Processing', updated_at=? WHERE id=?", (now_iso(), row["id"]))
                job = dict(row)
        if not job:
            await asyncio.sleep(1.0)
            continue
        await asyncio.to_thread(
            crawl_job,
            job["id"],
            job["start_url"],
            MAX_PAGES if not job.get("max_pages") else int(job["max_pages"]),
            MAX_DEPTH if not job.get("max_depth") else int(job["max_depth"]),
        )


app = FastAPI(title="Serplock SEO Worker", version="1.0.0")


@app.on_event("startup")
async def on_startup() -> None:
    if len(WORKER_SECRET) < 32:
        raise RuntimeError("SEO_WORKER_SECRET must be set to a random secret of at least 32 characters.")
    init_db()
    asyncio.create_task(worker_loop())


def fetch_job(job_id: str, user_id: str, project_id: str) -> dict[str, Any] | None:
    with db() as conn:
        row = conn.execute(
            "SELECT * FROM seo_jobs WHERE id=? AND user_id=? AND project_id=?",
            (job_id, user_id, project_id),
        ).fetchone()
    if not row:
        return None
    data = dict(row)
    return {
        "id": data["id"],
        "userId": data["user_id"],
        "projectId": data["project_id"],
        "startUrl": data["start_url"],
        "status": data["status"],
        "createdAt": data["created_at"],
        "updatedAt": data["updated_at"],
        "progress": json.loads(data["progress_json"] or "{}"),
        "result": json.loads(data["result_json"]) if data["result_json"] else None,
        "error": data["error"],
    }


@app.get("/health")
def health() -> dict[str, Any]:
    with db() as conn:
        counts = {row["status"]: row["count"] for row in conn.execute("SELECT status, COUNT(*) AS count FROM seo_jobs GROUP BY status")}
    return {"ok": True, "service": "Serplock SEO Worker", "version": "1.0.0", "jobs": counts}


@app.post("/api/crawls", status_code=202)
def create_crawl(
    payload: dict[str, Any],
    x_seo_worker_secret: str | None = Header(default=None, alias="X-SEO-Worker-Secret"),
    x_seo_user_id: str | None = Header(default=None, alias="X-SEO-User-Id"),
) -> dict[str, Any]:
    user_id = verify_auth(x_seo_worker_secret, x_seo_user_id, payload.get("user_id"))
    project_id = str(payload.get("project_id") or "")
    if not project_id or len(project_id) > 128:
        raise HTTPException(status_code=400, detail="A valid project ID is required.")
    try:
        start_url = validate_url(payload.get("start_url"))
    except Exception as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    max_pages = payload.get("max_pages", 100)
    max_depth = payload.get("max_depth", 3)
    if not isinstance(max_pages, int) or not 1 <= max_pages <= MAX_PAGES:
        raise HTTPException(status_code=400, detail=f"max_pages must be between 1 and {MAX_PAGES}.")
    if not isinstance(max_depth, int) or not 0 <= max_depth <= MAX_DEPTH:
        raise HTTPException(status_code=400, detail=f"max_depth must be between 0 and {MAX_DEPTH}.")
    job_id = uuid.uuid4().hex
    created = now_iso()
    progress = {"pagesCrawled": 0, "pagesDiscovered": 1, "currentUrl": None}
    with db() as conn:
        active = conn.execute(
            "SELECT COUNT(*) AS count FROM seo_jobs WHERE user_id=? AND status IN ('Queued','Processing')",
            (user_id,),
        ).fetchone()["count"]
        if active >= 2:
            raise HTTPException(status_code=429, detail="A maximum of two crawl jobs per user may be queued or processing.")
        conn.execute(
            """INSERT INTO seo_jobs (id,user_id,project_id,start_url,status,created_at,updated_at,progress_json,max_pages,max_depth)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (job_id, user_id, project_id, start_url, "Queued", created, created, json.dumps(progress), max_pages, max_depth),
        )
    return {"id": job_id, "status": "Queued", "createdAt": created, "progress": progress}


@app.get("/api/crawls/{job_id}")
def get_crawl(
    job_id: str,
    user_id: str = Query(...),
    project_id: str = Query(...),
    x_seo_worker_secret: str | None = Header(default=None, alias="X-SEO-Worker-Secret"),
    x_seo_user_id: str | None = Header(default=None, alias="X-SEO-User-Id"),
) -> dict[str, Any]:
    verify_auth(x_seo_worker_secret, x_seo_user_id, user_id)
    job = fetch_job(job_id, user_id, project_id)
    if not job:
        raise HTTPException(status_code=404, detail="Crawl job not found for this user and project.")
    return job


@app.delete("/api/crawls/{job_id}")
def cancel_crawl(
    job_id: str,
    user_id: str = Query(...),
    project_id: str = Query(...),
    x_seo_worker_secret: str | None = Header(default=None, alias="X-SEO-Worker-Secret"),
    x_seo_user_id: str | None = Header(default=None, alias="X-SEO-User-Id"),
) -> dict[str, Any]:
    verify_auth(x_seo_worker_secret, x_seo_user_id, user_id)
    job = fetch_job(job_id, user_id, project_id)
    if not job:
        raise HTTPException(status_code=404, detail="Crawl job not found for this user and project.")
    with db() as conn:
        conn.execute("UPDATE seo_jobs SET cancel_requested=1, updated_at=? WHERE id=?", (now_iso(), job_id))
        if job["status"] == "Queued":
            conn.execute("UPDATE seo_jobs SET status='Cancelled' WHERE id=?", (job_id,))
    return {"id": job_id, "status": "Cancelled", "cancelRequested": True}
