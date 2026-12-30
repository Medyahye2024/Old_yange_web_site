# Old_yange_web_site

Ould Yenge Info: Arabic (RTL) news PWA. React + Vite front end, Cloudflare Pages Functions, D1 and R2.

- Local dev: `npm install && npm run dev`
- Deploy: see [DEPLOY.md](DEPLOY.md)
- Admin guide: see [GUIDE_ADMIN.md](GUIDE_ADMIN.md)

## Structure
- `src/` — React site (public pages + admin panel in `src/pages/admin/`)
- `functions/` — Cloudflare Pages Functions (API, Open Graph pages)
- `workers/` — cron worker (scheduled posts, cleanup, backups, auto-delete)
- `migrations/` — D1 schema (`wrangler d1 migrations apply`)
- `mobile/` — Flutter Android app, see [mobile/README.md](mobile/README.md)
- `public/downloads/` — the APK files served by the site's download button

Local full-stack test (real functions + local D1): create `.dev.vars` (see DEPLOY.md), then `npm run dev:full`.
`npm run dev` uses a lightweight mock API and does not include every admin feature.
