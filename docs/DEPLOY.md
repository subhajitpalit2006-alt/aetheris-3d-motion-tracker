# Zero-Cost Deployment Guide

**AETHERIS** is entirely static, client-side, and requires zero backend servers, databases, or API keys. It can be hosted on any static edge hosting platform for free.

---

## 1. Cloudflare Pages (Recommended)

Cloudflare Pages provides free unlimited bandwidth, edge acceleration, automated SSL, and full support for custom header rules.

### Step-by-Step Deployment
1. Push your repository to **GitHub** or **GitLab**.
2. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and navigate to **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Select your repository and configure the build settings:
   - **Framework Preset**: `Vite` (or `None`)
   - **Build Command**: `npm run build`
   - **Build Output Directory**: `dist`
4. In **Environment Variables**, add:
   - Variable name: `NODE_VERSION`
   - Value: `20`
5. Click **Save and Deploy**.

### Headers and SPA Routing
The repository includes:
- `public/_headers`: Configures `Permissions-Policy: camera=(self)` allowing WebRTC camera access, and sets long-term immutable caching for hashed chunks.
- `public/_redirects`: Provides client-side SPA routing fallback (`/* /index.html 200`).

> [!IMPORTANT]
> **HTTPS Requirement**: Modern browsers enforce WebRTC camera access exclusively over secure origins (`https://`) or `localhost`. Cloudflare Pages automatically assigns a free SSL certificate to all project domains (`*.pages.dev`).

---

## 2. Alternative Free Hosting Platforms

| Platform | Build Command | Output Directory | Environment Variables | Static Headers |
|---|---|---|---|---|
| **Cloudflare Pages** | `npm run build` | `dist` | `NODE_VERSION=20` | `public/_headers` |
| **Netlify** | `npm run build` | `dist` | `NODE_VERSION=20` | `public/_headers` |
| **Vercel** | `npm run build` | `dist` | None (Vercel auto-detects Node 20) | `vercel.json` |

### Netlify Deployment
1. Import from Git in Netlify Dashboard.
2. Build command: `npm run build`, Publish directory: `dist`.
3. Set environment variable `NODE_VERSION` to `20`.
4. Deploy!

### Vercel Deployment
1. Import git repository in Vercel.
2. Framework preset: `Vite`.
3. Deploy!

---

## 3. MIME Types & Binary Static Assets
MediaPipe loads WebAssembly modules (`.wasm`) and model weights (`.task`):
- `public/wasm/*` is served with `Content-Type: application/wasm`.
- `public/models/*` is served with `Content-Type: application/octet-stream`.

All static assets are bundled locally in the repository and copied to `/public` by `scripts/fetch-assets.mjs` during the build step, ensuring zero runtime CDN dependencies.
