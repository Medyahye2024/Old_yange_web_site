# Deploying to Cloudflare (Pages + D1 + R2)

All commands are run from the project folder. You need a free Cloudflare account and Node 20+.

## 1. Login
    npx wrangler login

## 2. Create the database and bucket
    npx wrangler d1 create ould-yenge-db
    npx wrangler r2 bucket create ould-yenge-media

Copy the `database_id` printed by the first command into BOTH `wrangler.toml` and `workers/wrangler.toml`.

## 2b. Image storage without a card: Supabase Storage
Create a public bucket named `media` in Supabase, put the project URL in `SUPABASE_URL` (already in `wrangler.toml`),
and store the secret key (never commit it):

    npx wrangler pages secret put SUPABASE_SECRET_KEY --project-name ould-yenge
    npx wrangler secret put SUPABASE_SECRET_KEY -c workers/wrangler.toml

If `SUPABASE_URL` + `SUPABASE_SECRET_KEY` are set they are used for images; otherwise R2 (`MEDIA`) is used.
The cron worker also pings Supabase every run so the free project is not paused for inactivity.

## 3. Apply the schema and seed data
    npx wrangler d1 execute ould-yenge-db --remote --file=migrations/0001_init.sql
    npx wrangler d1 execute ould-yenge-db --remote --file=migrations/0002_seed.sql
    npx wrangler d1 execute ould-yenge-db --remote --file=migrations/0003_admin_auth.sql

`0003` creates the table that lets the admin change the password from the panel (without it "change password" fails).
Existing installs: run only the `0003` line.

## 4. Create the Pages project and deploy
    npm install
    npm run build
    npx wrangler pages project create ould-yenge --production-branch main
    npx wrangler pages deploy dist --project-name ould-yenge

The site is then at `https://ould-yenge.pages.dev` (set `SITE_URL` in `wrangler.toml` to the real URL).
D1/R2 bindings come from `wrangler.toml`; if the dashboard shows them missing, add them under
Pages project > Settings > Bindings (DB -> ould-yenge-db, MEDIA -> ould-yenge-media).

## 5. Secrets (never committed)
Generate the admin password hash:

    node scripts/hash-password.mjs "your-strong-password"

Then set each secret:

    npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name ould-yenge
    npx wrangler pages secret put SESSION_SECRET --project-name ould-yenge     # any long random string
    npx wrangler pages secret put IP_SALT --project-name ould-yenge            # any long random string
    npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name ould-yenge
    npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name ould-yenge
    npx wrangler pages secret put TELEGRAM_CHAT_ID --project-name ould-yenge
    npx wrangler pages secret put RESEND_API_KEY --project-name ould-yenge

Put the public Turnstile site key in `TURNSTILE_SITE_KEY` in `wrangler.toml` `[vars]`, then redeploy.
Without `SESSION_SECRET`, admin login and report image uploads are refused. Without Turnstile keys the
spam check is skipped (fine for testing, not for production).

## 6. Cron worker (scheduled posts, cleanup, backups)
    npx wrangler deploy -c workers/wrangler.toml

## 7. Optional: auto-deploy from GitHub
Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git, pick the repo.
Build command `npm run build`, output directory `dist`. Add the D1/R2 bindings and secrets in the project settings.

## 8. Android app and backups
- The APK files live in `public/downloads/` (see `mobile/README.md` to rebuild them). Rebuild and redeploy the site after copying new APKs.
- **Backups:** the cron worker no longer writes backups to storage, because the image bucket is public and a backup
  contains reporters' contact details and exact locations. Use *Settings > Backup now (JSON)* in the admin panel
  monthly and keep the file somewhere private.
- Local full-stack test: create `.dev.vars` with `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `IP_SALT`, run
  `npx wrangler d1 migrations apply ould-yenge-db --local`, then `npm run dev:full`.
