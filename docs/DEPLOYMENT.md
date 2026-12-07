# Deployment & Resend Relay Guide

`cthanhdev-portfolio` is configured in [astro.config.mjs](file:///D:/02-Projects/cthanhdev-portfolio/astro.config.mjs) with `output: 'static'` and the `@astrojs/node` (`mode: 'standalone'`) adapter so all pages compile to static HTML while `POST /api/contact` (`export const prerender = false`) runs on demand.

## Environment Variables (`.env`)

Copy `.env.example` to `.env` for local or production runtime configuration:

| Variable | Required | Default / Behavior | Description |
| :--- | :--- | :--- | :--- |
| `PUBLIC_SITE_URL` | Recommended | `https://cthanhdev.dev` (in `astro.config.mjs`) / `http://localhost:4321` (`.env.example`) | Canonical site URL for OpenGraph & metadata |
| `RESEND_API_KEY` | Optional | Unset (local simulation mode) | Resend API token for real email delivery on `POST /api/contact` |
| `CONTACT_TO_EMAIL` | Optional | `phicongthanh2007@gmail.com` | Destination inbox for contact form submissions |
| `CONTACT_FROM_EMAIL` | Optional | `onboarding@resend.dev` | Verified Resend sender identity |

> **Local Mode:** When `RESEND_API_KEY` is empty or omitted, `POST /api/contact` validates the payload with Zod (`src/lib/validation/contact.ts`), logs the structured inquiry to server stdout, and returns HTTP `200` with a simulated `dispatchId` so all 4 Contact Terminal states work out of the box.

## Option A: Self-Hosted Node.js / Docker Standalone

With the default `@astrojs/node` standalone adapter:

```powershell
npm run build
$env:HOST="0.0.0.0"
$env:PORT="4321"
node ./dist/server/entry.mjs
```

### Example Dockerfile

```dockerfile
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
EXPOSE 4321
CMD ["node", "./dist/server/entry.mjs"]
```

## Option B: Deploying to Vercel

`astro.config.mjs` already includes `@astrojs/vercel` (`^9.x` for Astro 5) and automatically switches from `@astrojs/node` to `vercel()` whenever `VERCEL` is set in the build environment:

```js
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

const isVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://cthanhdev.vercel.app',
  output: 'static',
  adapter: isVercel ? vercel() : node({ mode: 'standalone' }),
  // ...keep existing integrations, markdown, and vite config
});
```

1. Push to GitHub (`main`) connected to the Vercel project (e.g. `ct-hanh-dev/cthanhdev` → `https://cthanhdev.vercel.app`).
2. Optionally add `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, and `PUBLIC_SITE_URL` in Vercel Project Settings → Environment Variables.

## Option C: Deploying to Cloudflare Pages

1. Install the Cloudflare adapter:
   ```powershell
   npm install @astrojs/cloudflare
   ```
2. Swap the adapter import in `astro.config.mjs`:
   ```js
   import cloudflare from '@astrojs/cloudflare';

   export default defineConfig({
     site: process.env.PUBLIC_SITE_URL || 'https://cthanhdev.dev',
     output: 'static',
     adapter: cloudflare(),
     // ...keep existing integrations, markdown, and vite config
   });
   ```
3. Configure environment bindings in Cloudflare Pages (`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `PUBLIC_SITE_URL`).

## Pre-Release Verification Checklist

Run the full verification pipeline before tagging any production release:

```powershell
npm run typecheck
npm run test
npm run build
npm run test:e2e
```
