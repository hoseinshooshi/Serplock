# Deployment & Integration Guide — SEO Workspace

This project combines a React + Vite frontend with an Express backend (`server.ts` / `api/index.ts`), Firebase Authentication & Firestore persistence, real **Google Search Console** OAuth 2.0 reporting, and a modular **Image Processing Studio** (`rembg`, `Real-ESRGAN`, `Pillow`).

---

## 1. Architecture Overview

| Layer | Purpose | Deployment Target |
| :--- | :--- | :--- |
| **Frontend SPA** | Redesigned SEO Workspace, Search Console dashboard, Image Processing Studio | Vercel Static Build (`dist/`) |
| **Node / Express API** | `/api/gsc/*` (OAuth, encrypted token vault, GSC proxy) & `/api/image/*` (validation, WebP adapter, async jobs) | Vercel Serverless Function (`api/index.ts`) or `tsx server.ts` |
| **Python WebP Serverless** | Optional serverless `Pillow` WebP endpoint (`/api/python/webp`) | Vercel Python Function (`api/python/webp.py`) |
| **Dedicated ML Worker** | Heavy inference for `rembg` (Background Remover) and `Real-ESRGAN` (2x/4x Upscaler) | Docker container (`worker/Dockerfile`) on Cloud Run, Railway, Fly.io, or Render |
| **Firebase Auth & Firestore** | Registered Google Sign-In + project entities & non-secret GSC metadata | Firebase Project (`firebase-applet-config.json`) |

> **Why a separate Python Worker for `rembg` & `Real-ESRGAN`?**
> `rembg` (`onnxruntime` + U2-Net weights) and `Real-ESRGAN` (`torch` + RRDBNet weights) exceed Vercel's serverless bundle size and execution limits. The Express backend isolates them behind `IMAGE_WORKER_URL` so WebP conversion runs immediately while heavy ML jobs proxy cleanly when a worker URL is configured.

---

## 2. Environment Variables

Configure these in `.env` locally and in **Vercel Project Settings → Environment Variables** in production:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APP_URL` | Recommended | Public base URL (e.g. `https://your-domain.vercel.app`) |
| `GOOGLE_CLIENT_ID` | For GSC | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | For GSC | Google Cloud OAuth 2.0 Web Client Secret (server-only) |
| `GOOGLE_REDIRECT_URI` | Optional | Explicit OAuth callback URL (`${APP_URL}/api/gsc/oauth/callback`) |
| `TOKEN_ENCRYPTION_KEY` | **Required in Prod** | 64-char hex or passphrase used for AES-256-GCM token encryption & HMAC state |
| `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL` | Recommended in Vercel | Persistent Redis REST endpoint for multi-instance GSC encrypted vault storage |
| `KV_REST_API_TOKEN` / `UPSTASH_REDIS_REST_TOKEN` | Recommended in Vercel | Auth token for Vercel KV / Upstash Redis |
| `IMAGE_WORKER_URL` | For `rembg` & `Real-ESRGAN` | Base URL of the deployed Python FastAPI worker (`worker/`) |
| `IMAGE_WORKER_SECRET` | Recommended | Shared bearer secret sent in `Authorization: Bearer ...` to the Python worker |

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
3. Add **Upstash Redis** (or **Vercel KV**) from the Vercel Marketplace so encrypted GSC refresh tokens persist reliably across serverless cold starts (`KV_REST_API_URL` / `KV_REST_API_TOKEN`).
4. Set `TOKEN_ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `APP_URL` in Vercel Environment Variables.
5. Deploy via `vercel --prod` or Git push.

---

## 5. Deploying the Python ML Worker (`worker/`)

Build and deploy the standalone FastAPI service (`rembg`, `Real-ESRGAN`, `Pillow`) anywhere Docker containers run:

```bash
cd worker
docker build -t seo-image-worker .
docker run -p 8080:8080 -e IMAGE_WORKER_SECRET=your-secret seo-image-worker
```

Recommended cloud hosts:
- **Google Cloud Run**: `gcloud run deploy seo-image-worker --source ./worker --memory 4Gi --cpu 2 --timeout 300`
- **Railway / Fly.io / Render**: Deploy directly from `worker/Dockerfile` with `>= 2–4 GB RAM` (needed for ONNX & PyTorch models).

Once deployed, set `IMAGE_WORKER_URL=https://your-worker-url` and `IMAGE_WORKER_SECRET` in Vercel environment variables.

---

## 6. Local Development & Verification

```bash
npm install
npm run dev          # Starts Express + Vite on http://localhost:3000
npm run build        # Production Vite build
npm run lint         # TypeScript typecheck (tsc --noEmit)
npx tsx --test server/services/crypto.test.ts server/services/imageValidation.test.ts src/utils/gscHelpers.test.ts
```
