# Serplock SEO Worker

This independent FastAPI service runs bounded whole-site crawl jobs outside Vercel Functions. It requires persistent storage at `/data` (SQLite) and is intentionally not exposed directly to browsers.

## Deploy

Build this folder as a Docker image. Mount a persistent volume at `/data`. Run exactly one container/worker process for this SQLite-backed queue.

Required environment:
- `SEO_WORKER_SECRET`: random secret, at least 32 characters. Must match the Vercel server environment.
- `SEO_WORKER_DATABASE`: optional SQLite file; default `/data/seo_jobs.sqlite3`.

Expose the service over HTTPS. On the Serplock Vercel project, set:
- `SEO_WORKER_URL=https://your-worker.example`
- `SEO_WORKER_SECRET=<same shared secret>`

The secret is sent only from the authenticated Serplock backend to this service. Do not put it in React or public environment variables.

## Limits and safety

- 250 pages per crawl and depth 5 maximum.
- At most two queued/processing jobs per user; one crawl is executed at a time by the single worker process.
- Same-origin discovery only; robots.txt is obeyed.
- Private, loopback, link-local, reserved, multicast and non-global IP addresses are rejected before each request and redirect.
- URL credentials and non-HTTP protocols are rejected. Redirects to another origin are blocked.
- Individual responses are capped at 1 MB and 20 seconds total transfer time.
- Robots/sitemap discovery is bounded; sitemap URLs on other origins are ignored.
- Reports are scoped by both Firebase UID and project ID passed by Serplock. All job routes require the shared server-to-server secret.
- Job rows and reports older than 30 days are deleted on startup.
- SQLite data must be retained on a persistent volume. This service is not deployed by Vercel and must be configured separately.

The crawler is a technical audit aid, not a Google indexing guarantee. JavaScript rendering and external broken-link/fragment checks are not part of this first worker release.
