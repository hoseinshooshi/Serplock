# Deployment & Integration Guide — SEO Workspace

This project combines a React + Vite frontend with an Express backend (`server.ts` / `api/index.ts`), Firebase Authentication & Firestore persistence, real **Google Search Console** OAuth 2.0 reporting, and a modular **Image Processing Studio** (`rembg`, `Real-ESRGAN`, `Pillow`).

---

## 1. Architecture Overview

| Layer | Purpose | Deployment Target |
| :--- | :--- | :--- |
| **Frontend SPA** | Redesigned SEO Workspace, Search Console dashboard, Image Processing Studio | Vercel Static Build (`dist/`) |
| **Node / Express API** | `/api/gsc/*` (OAuth, encrypted token vault, GSC proxy) & authenticated `/api/image/*` (validation, WebP adapter, synchronous worker proxy) | Vercel Serverless Function (`api/index.ts`) or `tsx server.ts` |
| **Python WebP Serverless** | Optional serverless `Pillow` WebP endpoint (`/api/python/webp`) | Vercel Python Function (`api/python/webp.py`) |
| **Dedicated ML Worker** | Heavy inference for `rembg` (Background Remover) and `Real-ESRGAN` (2x/4x Upscaler) | Docker container (`worker/Dockerfile`) on Cloud Run, Railway, Fly.io, or Render |
| **Firebase Auth & Firestore** | Registered Google Sign-In + project entities & non-secret GSC metadata | Firebase Project (`firebase-applet-config.json`) |

> **Why a separate Python Worker for `rembg` & `Real-ESRGAN`?**
> `rembg` (`onnxruntime` + U2-Net weights) and `Real-ESRGAN` (`torch` + RRDBNet weights) run in the separate worker. The API proxies requests synchronously and enforces a 25-second upstream timeout on Vercel (the configured function limit is 30 seconds). Long-running image jobs can therefore time out; do not enable async job polling until durable blob storage and a persistent queue/worker consumer are deployed. The old process-local `Map` queue has been removed.

---

## 2. Environment Variables

Configure these in `.env` locally and in **Vercel Project Settings → Environment Variables** in production:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APP_URL` | **Required in Prod** | Canonical HTTPS origin only (e.g. `https://your-domain.vercel.app`; no path/query) |
| `GOOGLE_CLIENT_ID` | For GSC | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | For GSC | Google Cloud OAuth 2.0 Web Client Secret (server-only) |
| `GOOGLE_REDIRECT_URI` | Optional | Explicit OAuth callback URL (`${APP_URL}/api/gsc/oauth/callback`) |
| `TOKEN_ENCRYPTION_KEY` | **Required in Prod** | 64-char hex or passphrase used for AES-256-GCM token encryption & HMAC state |
| `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL` | **Required in Prod** | Persistent Redis REST endpoint for GSC encrypted vault storage; production startup fails without it |
| `KV_REST_API_TOKEN` / `UPSTASH_REDIS_REST_TOKEN` | **Required in Prod** | Auth token for Vercel KV / Upstash Redis |
| `IMAGE_WORKER_URL` | For `rembg` & `Real-ESRGAN` | Base URL of the deployed Python FastAPI worker (`worker/`) |
| `IMAGE_WORKER_SECRET` | **Required with Worker** | Shared secret sent in the `X-Worker-Secret` header; the Worker refuses to start without it |

Generate a secure `TOKEN_ENCRYPTION_KEY`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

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
docker run -p 8080:8080 -e IMAGE_WORKER_SECRET=your-long-random-secret -e MAX_CONCURRENT_INFERENCES=1 seo-image-worker
```

Recommended cloud hosts:
- **Google Cloud Run**: `gcloud run deploy seo-image-worker --source ./worker --memory 4Gi --cpu 2 --timeout 300`
- **Railway / Fly.io / Render**: Deploy directly from `worker/Dockerfile` with `>= 2–4 GB RAM` (needed for ONNX & PyTorch models).

Once deployed, set `IMAGE_WORKER_URL=https://your-worker-url` and the identical `IMAGE_WORKER_SECRET` in Vercel environment variables. Production accepts HTTPS worker URLs only. The worker enforces a 15 MB input cap, 36 MP input cap, 64 MP / 16,384 px output cap, 128 MB output cap, and a default of one inference at a time.

---

## 6. Image API behavior and current async limitation

All `/api/image/*` routes require a Firebase ID token from a registered (non-anonymous) user. Authentication runs before Multer reads the upload into memory. The API rejects `?async=1` with `409 ASYNC_JOBS_NOT_CONFIGURED`; the frontend currently uses synchronous requests.

This is intentional: a durable async implementation needs persistent binary storage for inputs/outputs (for example, a private Cloud Storage bucket) plus a persistent queue and worker consumer. Storing only job metadata in Redis or keeping a Node `Map` is not sufficient. The current synchronous Vercel proxy aborts the worker request after 25 seconds to stay inside the 30-second function configuration. For longer Real-ESRGAN jobs, host the API on a runtime with a suitable request duration or add the full blob-storage + queue architecture before enabling async mode.

## 7. Local Development & Verification

```bash
npm install
npm run dev          # Starts Express + Vite on http://localhost:3000
npm run build        # Production Vite build
npm run lint         # TypeScript typecheck (tsc --noEmit)
npx tsx --test server/services/crypto.test.ts server/services/imageValidation.test.ts src/utils/gscHelpers.test.ts
```
