# Deployment & Integration Guide — SEO Workspace

This project combines a React + Vite frontend with an Express backend (`server.ts` / `api/index.ts`), Firebase Authentication & Firestore persistence, real **Google Search Console** OAuth 2.0 reporting, and a modular **Image Processing Studio** (`rembg`, `Real-ESRGAN`, `Pillow`).

---

## 1. Architecture Overview

| Layer | Purpose | Deployment Target |
| :--- | :--- | :--- |
| **Frontend SPA** | Redesigned SEO Workspace, Search Console dashboard, Image Processing Studio | Vercel Static Build (`dist/`) |
| **Node / Express API** | `/api/gsc/*` (OAuth, encrypted token vault, GSC proxy) & authenticated `/api/image/*` (validation, ticket issuer, WebP fallback) | Vercel Serverless Function (`api/index.ts`) or `tsx server.ts` |
| **Python WebP Serverless** | Optional serverless `Pillow` WebP endpoint (`/api/python/webp`) | Vercel Python Function (`api/python/webp.py`) |
| **Dedicated ML Worker** | Heavy inference for `rembg` (Background Remover) and `Real-ESRGAN` (2x/4x Upscaler) | Docker container (`worker/Dockerfile`) on Cloud Run, Railway, Fly.io, or Render |
| **Firebase Auth & Firestore** | Registered Google Sign-In + project entities & non-secret GSC metadata | Firebase Project (`firebase-applet-config.json`) |

> **Why a separate Python Worker for `rembg` & `Real-ESRGAN`?**
> `rembg` (`onnxruntime` + U2-Net weights) and `Real-ESRGAN` (`torch` + RRDBNet weights) run in the separate Worker. After Firebase authentication, the Node API issues a 120-second HMAC ticket scoped to the signed-in user and requested operation. The browser uploads and downloads image bytes directly to/from the Worker; the long-lived `IMAGE_WORKER_SECRET` never reaches the browser and large binaries do not pass through Vercel Functions. Worker CORS must allow the exact website origin. The old process-local `Map` queue has been removed; true background jobs remain disabled until persistent blob storage and a queue consumer are added.

---

## 2. Environment Variables

Configure these in `.env` locally and in **Vercel Project Settings → Environment Variables** in production:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APP_URL` | **Required in Prod** | Canonical HTTPS origin only (e.g. `https://your-domain.vercel.app`; no path/query) |
| `GOOGLE_CLIENT_ID` | For GSC | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | For GSC | Google Cloud OAuth 2.0 Web Client Secret (server-only) |
| `GOOGLE_REDIRECT_URI` | Optional | Explicit OAuth callback URL (`${APP_URL}/api/gsc/oauth/callback`) |
| `TOKEN_ENCRYPTION_KEY` | **Required in Prod** | Exactly 64 hexadecimal characters (32 bytes) used for AES-256-GCM token encryption & HMAC state |
| `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL` | **Required in Prod** | Persistent Redis REST endpoint for GSC encrypted vault storage; production startup fails without it |
| `KV_REST_API_TOKEN` / `UPSTASH_REDIS_REST_TOKEN` | **Required in Prod** | Auth token for Vercel KV / Upstash Redis |
| `IMAGE_WORKER_URL` | For image tools | HTTPS base URL of the deployed Python FastAPI worker (`worker/`) |
| `IMAGE_WORKER_SECRET` | **Required with Worker** | Random secret of at least 32 characters; used for server-to-server calls and short-lived HMAC upload tickets |
| `APP_URL` (Worker runtime) | **Required for browser uploads** | Canonical website origin allowed by Worker CORS |
| `APP_ENV` (Worker runtime) | **Required in Prod** | Set to `production` to disable the local development CORS origin |
| `IMAGE_WORKER_ALLOWED_ORIGINS` | Optional | Comma-separated exact extra origins for approved preview deployments |
| `MAX_CONCURRENT_INFERENCES` | Optional | `1` by default; only `1` or `2` accepted |
| `MAX_IN_FLIGHT_REQUESTS` | Optional | `2` by default; Worker rejects excess concurrent upload requests with HTTP 429; values 1–4 |

Generate secure production keys (use a different random value for each secret):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the same generated 32-byte random value for `IMAGE_WORKER_SECRET` on the Node API and Python Worker; do not reuse `TOKEN_ENCRYPTION_KEY`.

---

## 3. Google Cloud & Search Console OAuth 2.0 Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select your project (`genuine-attic-v8chg` or your production project).
2. Navigate to **APIs & Services → Library** and enable:
   - **Google Search Console API** (`searchconsole.googleapis.com` / `webmasters`)
3. Configure **OAuth Consent Screen**:
   - User Type: **External** (or Internal for Google Workspace orgs)
   - Scopes:
     - `https://www.googleapis.com/auth/webmasters.readonly`
     - `https://www.googleapis.com/auth/userinfo.email`
   - While in Testing mode, add your Google test user emails under **Test users**.
4. Create **Credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins**:
     - `http://localhost:3000`
     - `https://your-domain.vercel.app`
   - **Authorized redirect URIs**:
     - `http://localhost:3000/api/gsc/oauth/callback`
     - `https://your-domain.vercel.app/api/gsc/oauth/callback`
5. Copy the **Client ID** and **Client Secret** into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

---

## 4. Deploying the Web App on Vercel

1. Connect the repository to Vercel.
2. Vercel automatically detects `vercel.json` (`buildCommand: npm run build`, `outputDirectory: dist`, rewrites for `/api/*` and `/api/python/webp`).
3. Add **Upstash Redis** (or compatible Vercel KV REST integration) before deploying. It is mandatory for production GSC storage; the app fails fast if Redis is missing or not reachable when accessed.
4. Set `TOKEN_ENCRYPTION_KEY`, `APP_URL`, `KV_REST_API_URL`, and `KV_REST_API_TOKEN` in Vercel Environment Variables. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` together when enabling GSC. Set `GOOGLE_REDIRECT_URI` only when it is the matching callback under `APP_URL`.
5. Deploy via `vercel --prod` or Git push.

---

## 5. Deploying the Python ML Worker (`worker/`)

Build and deploy the standalone FastAPI service (`rembg`, `Real-ESRGAN`, `Pillow`) anywhere Docker containers run. `IMAGE_WORKER_SECRET` is mandatory; the service will refuse to start without it. Keep `MAX_CONCURRENT_INFERENCES=1` unless the host has enough memory for parallel model inference:

```bash
cd worker
docker build -t seo-image-worker .
docker run -p 8080:8080 -e APP_ENV=production -e APP_URL=https://your-domain.example -e IMAGE_WORKER_SECRET=your-64-character-hex-secret -e MAX_CONCURRENT_INFERENCES=1 seo-image-worker
```

Recommended cloud hosts:
- **Google Cloud Run**: `gcloud run deploy seo-image-worker --source ./worker --memory 4Gi --cpu 2 --timeout 300 --allow-unauthenticated --set-env-vars APP_ENV=production,APP_URL=https://your-domain.example,MAX_CONCURRENT_INFERENCES=1` (add `IMAGE_WORKER_SECRET` through Secret Manager; do not place a production secret in shell history or source control).
- **Railway / Fly.io / Render**: Deploy directly from `worker/Dockerfile` with `>= 2–4 GB RAM` (needed for ONNX & PyTorch models).

For Cloud Run direct browser uploads, the service must be publicly reachable at the platform ingress layer (`--allow-unauthenticated`); the FastAPI image endpoints still require a valid 120-second operation-scoped HMAC ticket or the server-only shared secret. The health endpoint is intentionally public. Do not treat platform-level public ingress as endpoint-level authorization. Once deployed, set `IMAGE_WORKER_URL=https://your-worker-url` and the identical `IMAGE_WORKER_SECRET` in Vercel environment variables. Set `APP_URL` and `APP_ENV=production` on the Worker service; add approved Preview origins to `IMAGE_WORKER_ALLOWED_ORIGINS`. Production accepts HTTPS worker URLs only. The worker enforces a 15 MB input cap, 36 MP input cap, 64 MP / 16,384 px output cap, 128 MB output cap, and a default of one inference at a time.

---

## 6. Image API behavior and current async limitation

All `/api/image/*` routes require a Firebase ID token from a registered (non-anonymous) user. Authentication runs before Multer reads the upload into memory. When the Worker is configured, the browser requests a short-lived operation ticket and then uploads the file directly to the Worker. This avoids Vercel's Function request and response payload ceilings. The frontend converts the binary result to its existing preview/download representation. The API rejects `?async=1` with `409 ASYNC_JOBS_NOT_CONFIGURED`; the current browser flow remains synchronous.

This is intentional: a durable async implementation needs persistent binary storage for inputs/outputs (for example, a private Cloud Storage bucket) plus a persistent queue and worker consumer. Storing only job metadata in Redis or keeping a Node `Map` is not sufficient. When no Worker is configured, WebP falls back to Sharp through the Vercel API with a conservative 4 MB input limit and 2.9 MB output limit. Deploy the Worker to process larger images.

## 7. Local Development & Verification

```bash
npm install
npm run dev          # Starts Express + Vite on http://localhost:3000
npm run build        # Production Vite build
npm run lint         # TypeScript typecheck (tsc --noEmit)
npx tsx --test server/services/crypto.test.ts server/services/imageValidation.test.ts server/services/seoContentAnalyzer.test.ts src/utils/gscHelpers.test.ts
```


---

## 8. SEO Tools & Crawl Worker

The SEO Tools workspace is mounted inside the existing React/Express/Firebase application. It reuses Firebase bearer authentication, the active Firestore project, and the existing Google Search Console OAuth/token vault. It does not create a second GSC OAuth connection.

### Optional integrations

Set these only on the server/Vercel project (never as `VITE_*` or another public frontend variable):

- `PAGESPEED_INSIGHTS_API_KEY`: enables one-URL mobile/desktop PageSpeed Insights requests. Without it, the tool remains Not Configured.
- Keyword suggestions use Google's public Autocomplete suggestion endpoint and require no API key or paid provider account. This is an undocumented endpoint, may be rate-limited or changed by Google, and returns query ideas only—not search volume, CPC, competition or keyword difficulty.
- `SEO_WORKER_URL` and `SEO_WORKER_SECRET`: optional pair for the separate whole-site crawler service. They must be configured together; the secret must be at least 32 characters.

### Deploy the SEO Worker

The independent FastAPI worker is in `seo-worker/`. Build its Dockerfile and deploy it to a container platform that supports a persistent volume. Mount durable storage at `/data`; the worker stores queued jobs and reports in SQLite. Run one worker process/container for this SQLite-backed queue. See [seo-worker/README.md](seo-worker/README.md) for all limits and security boundaries.

Example:

```bash
docker build -t serplock-seo-worker ./seo-worker
docker run -p 8080:8080 \
  -e SEO_WORKER_SECRET="<random-secret-at-least-32-characters>" \
  -v seo-worker-data:/data \
  serplock-seo-worker
```

Expose the service over HTTPS, then set the same secret and its HTTPS URL as `SEO_WORKER_SECRET` and `SEO_WORKER_URL` in Vercel. The Vercel Express API authenticates the user with Firebase and then calls the worker server-to-server. Do not expose the shared worker secret to the browser. The worker caps crawl size, obeys robots.txt, paces requests, rejects non-public IP destinations, revalidates redirects, and scopes job retrieval/cancellation by user and project. It is not deployed by Vercel automatically.

### Implemented limits in this release

- Content Analyzer accepts pasted HTML/text (maximum 500 KB). The optional URL field is report context only; it does not fetch the page or execute JavaScript.
- Sitemap validation accepts pasted XML (maximum 2 MB) and validates URL entries, host, duplicates and lastmod values. It is not a full XML schema validator.
- PageSpeed runs one URL per request. Multi-URL Lighthouse jobs are not run inside Vercel Functions.
- Keyword research uses Google's public Autocomplete suggestion endpoint without provider credentials or per-request billing. It returns up to 10 related query suggestions; it does not provide search volume, CPC, competition or keyword difficulty. The endpoint is undocumented and subject to rate limits or changes.
- Search Console & Visibility reuses the already connected GSC account. Visibility uses user-supplied monthly search volume and exact-matched observed GSC CTR; it is a custom directional metric, not a Google metric.
- Broken-link HTTP/fragment verification, JavaScript rendering, SERP-based semantic analysis, fact checking and competitor/backlink endpoints are not operational in this phase and are not represented with synthetic results.
- Run history is stored under the signed-in user's active Firestore project. Large reports are compacted before a history document is written; original input HTML/text is not saved.
