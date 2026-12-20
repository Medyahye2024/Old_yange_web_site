# Deploying to Cloudflare (Pages + D1 + R2)

All commands are run from the project folder. You need a free Cloudflare account and Node 20+.

## 1. Login
    npx wrangler login

## 2. Create the database and bucket
    npx wrangler d1 create ould-yenge-db
    npx wrangler r2 bucket create ould-yenge-media

Copy the `database_id` printed by the first command into BOTH `wrangler.toml` and `workers/wrangler.toml`.

## 3. Apply the schema and seed data
    npx wrangler d1 execute ould-yenge-db --remote --file=migrations/0001_init.sql
    npx wrangler d1 execute ould-yenge-db --remote --file=migrations/0002_seed.sql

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
