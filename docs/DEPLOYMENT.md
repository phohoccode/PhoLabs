# Deployment & Self-Hosting Guide

This guide covers local development, Cloudflare resource provisioning, Google OAuth setup, production deployment, and automated CI/CD uploads.

---

## 1. Local Development

### Prerequisites
- **Node.js** 20+ (verified on `v22.13.1`) and **npm**
- Git

### Setup Steps

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.dev.vars` (gitignored; never commit this file):

   ```bash
   node scripts/init-dev-vars.mjs admin "your-strong-password"
   ```

   To enable Google user login locally, append your OAuth credentials to `.dev.vars`:

   ```dotenv
   GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   ```

3. Apply all D1 migrations locally:

   ```bash
   npm run db:migrate:local
   ```

4. Run the local dev server:

   ```bash
   npm run dev
   ```

   Or build and run closer to the production Workers runtime:

   ```bash
   npm run preview
   ```

---

## 2. Provisioning Your Own Cloudflare Instance (Self-Hosting)

If you are deploying your own copy of PhoLabs to a different Cloudflare account, update `wrangler.jsonc` and `astro.config.mjs` with your own resource names and domain:

1. Authenticate Wrangler with your Cloudflare account:

   ```bash
   npx wrangler login
   ```

2. Create a Cloudflare D1 database:

   ```bash
   npx wrangler d1 create pholabs-hub-db
   ```

   Copy the returned `database_id` into `wrangler.jsonc` under `d1_databases[0].database_id`.

3. Create a Cloudflare R2 bucket:

   ```bash
   npx wrangler r2 bucket create pholabs-releases
   ```

4. Update `site` in `astro.config.mjs` to match your public production domain (used for canonical URLs, Open Graph metadata, `/sitemap.xml`, and `/source.json`).

---

## 3. Production Database Migrations & Secrets

1. Apply D1 migrations to the remote database:

   ```bash
   npm run db:migrate:remote
   ```

2. Generate a PBKDF2-SHA256 hash for your administrator password:

   ```bash
   node scripts/hash-password.mjs "your-production-password"
   ```

3. Upload Cloudflare Workers Secrets (never store secrets in `wrangler.jsonc` or Git):

   ```bash
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD_HASH
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put CI_TOKEN
   ```

   Optional secrets for Google OAuth user reviews:

   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```

4. Build and deploy:

   ```bash
   npm run deploy
   ```

5. *(Optional)* Attach a custom domain in the Cloudflare Dashboard under **Workers & Pages -> `<worker-name>` -> Settings -> Domains & Routes**.

---

## 4. Configuring Google OAuth 2.0 (Optional)

To enable public user sign-in and app reviews:

1. Open [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials) and create an **OAuth 2.0 Client ID** (Application type: **Web application**).
2. Add your authorized redirect URIs:
   - Local development: `http://localhost:4321/api/auth/google/callback`
   - Production: `https://<your-domain>/api/auth/google/callback`
3. Configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.dev.vars` (local) and `wrangler secret put` (production).

When these two variables are omitted, the public storefront continues to work normally and `GET /api/auth/user/me` reports `configured: false`.

---

## 5. GitHub Actions CI/CD Release Upload (Optional)

Add `CI_TOKEN` as a repository secret in GitHub and invoke `POST /api/ci/releases` after building your artifact:

```yaml
- name: Publish release to PhoLabs
  env:
    CI_TOKEN: ${{ secrets.PHOLABS_CI_TOKEN }}
  run: |
    curl --fail-with-body -X POST "https://<your-domain>/api/ci/releases" \
      -H "Authorization: Bearer $CI_TOKEN" \
      -F "project_slug=my-app" \
      -F "version=${{ github.ref_name }}" \
      -F "channel=stable" \
      -F "is_latest=true" \
      -F "changelog_md=Automated release from GitHub Actions" \
      -F "file=@./dist/MyApp.ipa"
```

Alternatively, you can publish builds directly to **GitHub Releases** and link them from `/admin/releases` using the one-click GitHub sync button—no `CI_TOKEN` required.

---

## 6. Troubleshooting

| Symptom | Cause | Resolution |
|---|---|---|
| `503` on `/api/auth/login` | Missing `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`/`ADMIN_PASSWORD`, or `SESSION_SECRET`. | Run `node scripts/init-dev-vars.mjs` locally or upload secrets via `wrangler secret put`. |
| `429` on `/api/auth/login` | 8 consecutive failed login attempts within 15 minutes. | Wait for the `Retry-After` window (15 minutes) to expire. |
| Google login redirects with `?auth_error=google_not_configured` | `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` not configured. | Set both variables in `.dev.vars` or Cloudflare Secrets and restart/redeploy. |
| Google OAuth `redirect_uri_mismatch` | Callback URL is not registered in Google Cloud Console. | Add exact `<origin>/api/auth/google/callback` to Authorized Redirect URIs. |
| Missing columns after pulling updates | Pending SQL migrations in `migrations/` have not been applied. | Run `npm run db:migrate:local` (local) or `npm run db:migrate:remote` (production). |
| TypeScript errors on `Env` bindings | `worker-configuration.d.ts` is out of sync with `wrangler.jsonc`. | Run `npm run cf-typegen` and then `npm run typecheck`. |
