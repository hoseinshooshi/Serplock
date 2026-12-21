# SEO Open-Source Repository Audit

**Audited for:** Serplock / SEO Workspace  
**Audit date:** 2026-12-13  
**Repository baseline:** `hoseinshooshi/Serplock`, branch `main` at `1737ac0367fb441af1d0c8eac7b30c1be4f80c7c`  
**Scope:** Repository metadata, file trees, README/configuration, license files and selected implementation files were inspected through GitHub. This is a source review, not a claim that all 15 projects were built or executed locally. Commit activity below reflects GitHub repository metadata observed on the audit date.

## Executive decisions

1. Keep Serplock's React 19 + Vite frontend, Express API, Firebase Auth/Firestore project model and existing GSC OAuth connection.
2. Do not transplant any of the independent applications, authentication layers, databases or frontends.
3. Build one deterministic HTML/content analysis engine in Serplock and use the currently selected project as its ownership/context boundary.
4. Use Google's PageSpeed Insights API for single-URL Lighthouse analysis; keep its API key on the server.
5. Use Google's public Autocomplete suggestions for free keyword ideation; do not claim search-volume/CPC/difficulty metrics without a data provider. Use the existing Search Console integration for first-party query performance. No OpenSEO or SEOToolSuite source code is copied.
6. Use a separate, authenticated SEO Worker for full-site crawling. Never run a long crawl inside a Vercel Function with the current 30-second limit.
7. Do not copy code from repositories with no explicit license, proprietary/custom licenses, or AGPL-3.0 under the requested policy.

## Existing Serplock architecture

| Area | Finding | Integration decision |
|---|---|---|
| Frontend | React 19 + Vite 8 + TypeScript; custom route state in `WorkspaceContext`; no React Router | Add SEO Tools routes to the existing route union and render the module through the existing App shell |
| UI / brand | Tailwind CSS 4 and existing CSS variables (sage `#7c9082`, warm canvas `#f8f7f4`, charcoal foreground); `BrandLogo` in Sidebar | Keep tokens, logo, spacing and visual identity |
| Authentication | Firebase Auth; Google sign-in and guest mode; backend verifies Firebase bearer tokens using Firebase Admin | Use the existing bearer verifier; reject anonymous users for persisted runs |
| Database | Firestore under `users/{uid}/projects/{projectId}/...`; local state cache exists as a fallback | Store run history in a project subcollection such as `seoToolRuns`; current Firestore wildcard rule already scopes it to the signed-in owner |
| Project data | Projects, pages, keywords, audits, content briefs, internal links and competitors already exist in `src/types/seo.ts` and Workspace state | Reuse current project and entity IDs; do not create a second project model |
| Backend | Shared Express factory `server/app.ts`; existing `/api/gsc/*` and `/api/image/*` routers | Add a single authenticated `/api/seo-tools/*` router |
| GSC | Existing OAuth + encrypted Redis vault + Search Analytics endpoints; current frontend already reads properties | Reuse current GSC client and tokens; no second OAuth flow |
| Deployment | Vercel rewrite to `api/index.ts`; API max duration 30 seconds; 1 GB memory | Keep fast single-page/provider calls in Functions; delegate whole-site crawls to the independent Worker |
| Async processing | Current image integration explicitly does not provide a durable async job queue | SEO crawl jobs use a separate service and persistent SQLite volume; API reports Worker-not-configured rather than simulating a job |

## Repository-by-repository findings

### 1. sundios/SEO-Lighthouse-Multiple-URLs

- **Repository:** https://github.com/sundios/SEO-Lighthouse-Multiple-URLs
- **Language / stack:** Python; `aiohttp`, `asyncio`, pandas, openpyxl.
- **Implemented behavior:** Reads an Excel URL column, sends Google PageSpeed Insights API v5 requests for mobile and desktop, extracts Lighthouse and CrUX fields, limits concurrency and writes an Excel report.
- **Configuration / external cost:** Requires a PageSpeed Insights API key in the script. Google API quota/rate limits apply. The script's sample uses a placeholder key.
- **Maintenance observed:** Last push metadata 2026-07-30.
- **License:** No repository license metadata and no root LICENSE file found in the inspected tree.
- **Execution / integration fit:** Standalone Python batch script; not a library or authenticated API. Vercel can invoke a single PSI request but should not run unbounded multi-URL batches.
- **Decision:** **Not copied.** No explicit license. Its multi-URL reporting workflow was reviewed; Serplock uses the official PSI API directly and will put multi-URL jobs behind the SEO Worker.

### 2. nkrusch/sitemap-generator

- **Repository:** https://github.com/nkrusch/sitemap-generator
- **Language / stack:** JavaScript browser extension; `extension-cli`; browser background and crawler scripts.
- **Implemented behavior:** Crawls links in a browser context (including client-rendered pages) and produces a sitemap; README notes it is intended for a few thousand pages, not tens of thousands.
- **Configuration / external cost:** No external paid API is described; execution requires a browser extension environment.
- **Maintenance observed:** Last push metadata 2023-07-15.
- **License:** MIT.
- **Execution / integration fit:** Browser-extension architecture is not a suitable backend module for Serplock/Vercel; its CORS and browser-context assumptions do not transfer to a server worker.
- **Decision:** **Evaluated only; no source copied.** Sitemap validation and discovery are handled by the SEO crawler worker and a single XML validator, avoiding a second crawl engine.

### 3. puneetindersingh/open-seo-crawler

- **Repository:** https://github.com/puneetindersingh/open-seo-crawler
- **Language / stack:** Python 3.10+; Flask, requests, BeautifulSoup, lxml, openpyxl; optional Playwright for JavaScript rendering.
- **Implemented behavior:** Concurrent crawl, per-host pacing, Retry-After/backoff, robots handling, sitemap discovery and recursion, duplicate title/description/H1/body detection, sitemap-vs-crawl orphan candidates, redirect-chain detection, structured page checks, severity-tagged findings, crawl comparison, JSON/CSV/XLSX export and optional JS rendering. The inspected `app.py` is a large standalone Flask application with filesystem-backed crawl reports and SSE routes.
- **Configuration / external cost:** Basic crawl is self-hosted and does not require a paid data API. Playwright/browser installation adds deployment size and resource requirements.
- **Maintenance observed:** Last push metadata 2026-12-13.
- **License:** MIT.
- **Execution / integration fit:** Excellent technical reference and code organization for checks/throttling, but its standalone Flask UI, local report files and unauthenticated routes must not be exposed as-is. Full crawl is not compatible with a 30-second Vercel function.
- **Decision:** **Inspired by; no application or authentication code copied.** Serplock's independent worker adopts the same general practices (robots, rate pacing, redirects, explicit issue evidence) while keeping Firebase ownership checks in the existing Express API.

### 4. kemalai/FreeCrawl-SEO-Tool

- **Repository:** https://github.com/kemalai/FreeCrawl-SEO-Tool
- **Language / stack:** TypeScript monorepo; Electron 41, React 19, Vite 7, Playwright, SQLite, internal `@freecrawl/core`, `@freecrawl/db` and shared-type packages; Node >=22.13.
- **Implemented behavior:** Desktop/CLI SEO crawler with large crawl caps, JS rendering, broad checks, internal-link visualization and multiple exports. It is an integrated desktop product, not just a crawler module.
- **Configuration / external cost:** Local desktop resources; some integrations such as Google services may require user credentials. Playwright/browser binaries increase image size and memory needs.
- **Maintenance observed:** Last push metadata 2026-12-12.
- **License:** MIT (Copyright Kemal Acar, 2026).
- **Execution / integration fit:** The monorepo depends on internal workspace packages, Electron, local SQLite and browser binaries. Directly importing the application would introduce an independent architecture and heavy runtime into a Vercel app.
- **Decision:** **Evaluated only; no code copied.** Its breadth was used as a feature checklist, not as an implementation dependency.

### 5. StanGirard/seo-audits-toolkit

- **Repository:** https://github.com/StanGirard/seo-audits-toolkit
- **Language / stack:** Python/Django backend, Docker Compose, React Admin frontend (React 17, react-admin 3, Material UI 4).
- **Implemented behavior:** README lists Lighthouse, SERP rank checks, keyword extraction, links/headers/images, sitemap extraction, security checks and summarization.
- **Configuration / external cost:** Self-hosted Docker services; external integrations may be required for SERP/rank features.
- **Maintenance observed:** Last push metadata 2023-02-06; metadata update is not treated as proof of recent code activity.
- **License:** No explicit root LICENSE file/license metadata found in inspected repository.
- **Execution / integration fit:** Legacy React Admin + Django app with its own auth/RBAC and database. Not a module for the current TypeScript/Express stack.
- **Decision:** **Not copied.** No license grant was identified; its feature list was only compared.

### 6. JustinBeckwith/linkinator

- **Repository:** https://github.com/JustinBeckwith/linkinator
- **Language / stack:** TypeScript/Node package; HTML parsing, URL, redirects and sitemap-related helpers; CLI and programmatic EventEmitter API.
- **Implemented behavior:** Checks links in HTML/Markdown/CSS, follows in-scope URLs, validates fragments and redirects, supports sitemap input and retries transient failures.
- **Configuration / external cost:** Self-hosted Node execution; no paid API key. Crawl concurrency, timeouts and allowed domains must be constrained.
- **Maintenance observed:** Last push metadata 2026-12-10; package version observed in package.json: 8.1.0; Node >=22.
- **License:** MIT.
- **Execution / integration fit:** Its programmatic API is attractive for a Node worker, but the inspected Serplock baseline has no direct Linkinator dependency and the current lockfile/runtime must be changed deliberately before bundling it.
- **Decision:** **Selected as the preferred future broken-link engine; not bundled in this first implementation.** The current single-page HTML analysis extracts link relationships; live HTTP/fragment verification remains a Worker capability and is not falsely marked ready.

### 7. oguzhan18/seo-tools-api

- **Repository:** https://github.com/oguzhan18/seo-tools-api
- **Language / stack:** TypeScript/NestJS 9, Express, Axios, Cheerio, Swagger, SerpApi client.
- **Implemented behavior:** README advertises audit, sitemap, rank, backlinks, competitor, page speed, content and internal linking modules. The inspected audit service is a simple HTTP fetch + Cheerio extraction of title, meta, images and links; README endpoints are broader than the inspected implementation.
- **Configuration / external cost:** SERP-related features depend on SerpApi; other data integrations need verification. No metering layer was observed in the inspected service files.
- **Maintenance observed:** Last push metadata 2025-02-13.
- **License:** package.json declares `UNLICENSED`; repository did not provide an open-source license grant.
- **Execution / integration fit:** Independent Nest application and Swagger API, plus a private/unlicensed package. The inspected service is too limited to adopt as an SEO crawler.
- **Decision:** **Not copied.** No code use.

### 8. eneiromatos/NebulaKeywordResearcher

- **Repository:** https://github.com/eneiromatos/NebulaKeywordResearcher
- **Language / stack:** Python; requests; configuration through INI.
- **Implemented behavior:** Collects autocomplete suggestions from Google, Bing, Yahoo, Ask, DuckDuckGo, Ecosia and Brave; removes duplicate suggestions and exports TXT. It does not provide search volume, CPC or keyword-difficulty metrics.
- **Configuration / external cost:** Search suggestion endpoints; no paid API key described. Availability and terms of each search engine endpoint can change.
- **Maintenance observed:** Last push metadata 2022-04-09.
- **License:** AGPL-3.0.
- **Execution / integration fit:** Small CLI/utility rather than a web API. Its code would trigger the AGPL requirements the user explicitly asked not to accept.
- **Decision:** **Not integrated.** No AGPL code is copied. Serplock uses Google's public Autocomplete suggestions independently; no Nebula code is copied.

### 9. nitishkgupta/seotoolsuite

- **Repository:** https://github.com/nitishkgupta/seotoolsuite
- **Language / stack:** TypeScript, Next.js 16, React 19; Material UI/HeroUI, Recharts, Axios.
- **Implemented behavior:** Keyword overview/suggestions/ideas, Google autocomplete, competitor traffic/ranked keywords/top pages and backlink checks. README explicitly says most research and backlink/competitor features require DataForSEO; autocomplete is listed as free.
- **Configuration / external cost:** DataForSEO credentials and per-request usage charges. README describes browser-side requests; Serplock must not expose provider credentials in the browser.
- **Maintenance observed:** Last push metadata 2026-12-11.
- **License:** MIT (Copyright Nitish K. Gupta).
- **Execution / integration fit:** It is a full Next.js application and has different UI/state/dependency choices. A full app port would duplicate Serplock's views and risk leaking API credentials.
- **Decision:** **Evaluated only; no source copied.** Its feature matrix was compared against OpenSEO; not selected as the implementation architecture.

### 10. sundios/google-visibility-score

- **Repository:** https://github.com/sundios/google-visibility-score
- **Language / stack:** Python notebooks/scripts and XLSX/CSV artifacts; repository tree primarily contains spreadsheets and script/data folders.
- **Implemented behavior:** README describes a visibility ratio using a user-maintained keyword list/search volume and GSC rankings, applying a CTR model to estimate captured demand. The README's old workflow uses its own OAuth script and local credential files.
- **Configuration / external cost:** Search Console credentials and manual monthly search-volume input; no paid provider required for the described formula.
- **Maintenance observed:** Last push metadata 2023-01-25.
- **License:** No explicit license metadata or root LICENSE file found.
- **Execution / integration fit:** Spreadsheet-oriented and creates its own OAuth flow, which conflicts with Serplock's existing GSC connection.
- **Decision:** **Methodology reference only; no code or workbook copied.** Serplock's visibility calculation will reuse its existing GSC connection and show its own formula/coverage limits.

### 11. every-app/open-seo

- **Repository:** https://github.com/every-app/open-seo
- **Language / stack:** TypeScript, React/Vite, Cloudflare Workers, D1, Drizzle, Better Auth, MCP and DataForSEO integrations.
- **Implemented behavior:** Current project includes keyword research, rank tracking, site audit, backlinks, competitor insights, AI visibility and GSC. Inspected server code includes DataForSEO Labs/backlinks adapters, GSC service, and a metering layer that reserves/settles spend around provider calls. Its database and deployment architecture is designed for Cloudflare/D1/Drizzle, not Firebase/Vercel.
- **Configuration / external cost:** DataForSEO API key; provider charges per endpoint request. The inspected current docs state DataForSEO is pay-as-you-go, usage is billed directly by the provider, and API pricing is endpoint-specific. No exact price is hardcoded in Serplock.
- **Maintenance observed:** Last push metadata 2026-12-09; current package version observed: 0.1.35.
- **License:** MIT (Copyright Ben Senescu, 2026).
- **Execution / integration fit:** It is the most current broad architecture reference, but migrating its app, auth, schema or UI would duplicate the existing platform and add Cloudflare-specific dependencies.
- **Decision:** **Evaluated only for architecture and provider-cost handling; no source code copied.** DataForSEO is not used by Serplock's keyword research implementation.

### 12. sethblack/black-seo-analyzer

- **Repository:** https://github.com/sethblack/black-seo-analyzer
- **Language / stack:** CLI/MCP crawler and native executable; includes external model/runtime notices.
- **Implemented behavior:** CLI/MCP tools for single-page checks, background crawl jobs, status, stored report query, severity summaries and crawl comparisons. README describes hosted paid plans and a local license key.
- **Configuration / external cost:** A paid license/trial key is required for local CLI/MCP use; hosted access has its own pricing. Additional model components have separate notices.
- **Maintenance observed:** Last push metadata 2026-11-17.
- **License:** Repository's `LICENSE.md` is a custom Lifetime Software Ownership License (LSOL), not a standard permissive open-source license. Separate BERT and PyTorch notices exist for bundled components.
- **Execution / integration fit:** Strong background-job UX reference, but the local executable/hosted service and license terms are unsuitable for code reuse without a separate purchase/license review.
- **Decision:** **Not copied.** Only its user-facing job lifecycle was considered as a design pattern.

### 13. flaqai/Awesome_SEO_Writing_Skill

- **Repository:** https://github.com/flaqai/Awesome_SEO_Writing_Skill
- **Language / stack:** Markdown skill files and small JavaScript scripts; no independent runtime service.
- **Implemented behavior:** SEO article template, editorial rubrics, writing workflows, deterministic SEO checks, semantic review, fact-check prompts, and publishing output guidance.
- **Configuration / external cost:** The skill files are local; optional image/AI workflows may call external services depending on how they are used.
- **Maintenance observed:** Last push metadata 2026-08-13.
- **License:** MIT (Copyright Flaq AI, 2026).
- **Execution / integration fit:** It is not a crawler or SEO data source. Its two-layer deterministic/semantic audit approach fits Serplock's content report architecture.
- **Decision:** **Inspired by; no skill text/scripts copied.** Serplock keeps its own rules and labels AI/semantic checks as unavailable until a model provider is configured.

### 14. hilmanski/contentswift

- **Repository:** https://github.com/hilmanski/contentswift
- **Language / stack:** Python FastAPI, Go scraping helper, PostgreSQL, Next.js; NLTK, Newspaper, BeautifulSoup, SerpApi.
- **Implemented behavior:** Searches Google SERP through SerpApi, fetches autocomplete suggestions, scrapes selected top results and extracts keywords/word counts for a basic content comparison.
- **Configuration / external cost:** SerpApi key is required and billed under SerpApi plan/credits. Scraping/search access is subject to its provider limits.
- **Maintenance observed:** Last push metadata 2023-10-31.
- **License:** No explicit open-source license file/metadata found. README says under heavy development and not for production.
- **Execution / integration fit:** Separate Docker/Go/Python/Next app and PostgreSQL; unsuitable for direct use and no license grant to copy.
- **Decision:** **Not copied.** SERP comparison is marked unavailable unless a licensed SERP provider is configured.

### 15. mjebrahimi/SeoTags

- **Repository:** https://github.com/mjebrahimi/SeoTags
- **Language / stack:** C#/.NET 6–9, ASP.NET Core MVC/Razor Pages, Schema.NET and Newtonsoft.Json.
- **Implemented behavior:** Generates SEO meta/link tags, Twitter Cards, Open Graph and JSON-LD objects such as Product, Article, Organization and WebSite.
- **Configuration / external cost:** NuGet library; no API key or paid data API required for its stated features. Dependencies have their own licensing obligations.
- **Maintenance observed:** Last push metadata 2026-05-04.
- **License:** MIT (Copyright Mohammad Javad Ebrahimi, 2021).
- **Execution / integration fit:** It generates tags in ASP.NET Razor; Serplock is React/TypeScript and analyzes received HTML, so the C# package cannot be embedded as-is.
- **Decision:** **Evaluated only; no source copied.** Its tag/schema categories inform the analyzer's reporting vocabulary only.

## Capability selection and overlap control

| Capability | Selected path | Avoided duplication |
|---|---|---|
| Multi-page crawling | One independent SEO Worker, designed around the practices reviewed in Open SEO Crawler | Do not embed FreeCrawl, OSAT and Black SEO Analyzer as three separate crawlers |
| Broken-link verification | Linkinator is the preferred Node worker library for a later explicit dependency integration | Do not create a second link checker inside each UI module |
| Sitemap | One sitemap parser in the SEO Worker plus one XML validation path | Do not combine the browser extension and multiple generators |
| Page metadata/content | One shared deterministic analyzer for HTML and text | No duplicate keyword density or SEO score engine |
| Keyword research | Google Autocomplete suggestions for free query ideation; existing GSC data remains separate and first-party | Do not invent search volume/CPC/difficulty; do not copy Nebula AGPL code |
| Search Console | Existing Serplock OAuth/API and encrypted vault | No second OAuth |
| Visibility | Transparent formula based on user-supplied volume and existing GSC metrics; CTR source is labeled | No copied spreadsheet, separate credentials or official-Google-score claim |
| PageSpeed | Official Google PageSpeed Insights API | No copy of unlicensed multi-URL script |
| Competitors/backlinks | Not implemented in this release; select a provider separately before adding data | Never infer backlink/competitor metrics from GSC or Autocomplete |

## Runtime, deployment and security boundaries

- Single-page analysis and provider calls are bounded API requests; the API does not expose provider credentials to React.
- Full crawling is not run inside Vercel Functions. SEO Worker must be deployed separately and have persistent storage for job reports.
- Worker URLs/secret are optional environment settings. Without them, crawl actions return an explicit not-configured response.
- The worker accepts only server-to-server authenticated requests, scopes jobs by the Firebase UID and project ID passed by the authenticated API, observes robots.txt by default, restricts pages/depth/concurrency and rejects loopback/private/link-local/reserved destinations.
- Firestore project-specific subcollection rules already scope run documents to the signed-in owner. Runs are stored under the currently selected project; do not use the demo seed data as real audit output.
- Keyword suggestions use Google's public, undocumented Autocomplete endpoint without provider billing. It may be rate-limited or changed and returns ideas only—not search volume, CPC, competition or difficulty.
- PageSpeed API key is server-only. PageSpeed's Lighthouse data is an API measurement, not an organic ranking guarantee; CrUX field availability can vary.
- Semantic intent/content coverage/LLM fact-checking are not claimed as deterministic. They remain unavailable until an approved AI/SERP provider is configured.

## What this audit does not claim

- The 15 repositories were not all built locally; selected source files and repository metadata were inspected through GitHub.
- The audit does not claim any paid API has been purchased or configured.
- The audit does not claim the separate SEO Worker is already deployed.
- A feature in the registry is not labelled operational unless the relevant code path and its required configuration exist.
