<div align="center">
  <img src="public/icons/icon-192.png" alt="PhoLabs Logo" width="88" height="88" />
  <h1>PhoLabs</h1>
  <p><strong>A lightweight, self-hosted app catalog and software release hub built for Cloudflare Workers.</strong></p>
  <p>
    <a href="README.md"><strong>English</strong></a> ·
    <a href="README.vi.md">Tiếng Việt</a>
  </p>
  <p>
    <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-5.18-BC52EE?style=flat-square&logo=astro&logoColor=white" alt="Astro 5.18" /></a>
    <a href="https://workers.cloudflare.com"><img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1%20%2B%20R2-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers, D1, and R2" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" /></a>
    <a href="https://github.com/phohoccode/PhoLabs/stargazers"><img src="https://img.shields.io/github/stars/phohoccode/PhoLabs?style=flat-square" alt="GitHub Stars" /></a>
  </p>
  <p>
    <a href="#key-features">Features</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#architecture-overview">Architecture</a> ·
    <a href="docs/API_REFERENCE.md">API Reference</a> ·
    <a href="docs/DEPLOYMENT.md">Deployment</a>
  </p>
</div>

---

## Overview

**PhoLabs** is a full-stack web application for showcasing, distributing, and managing free and open-source software releases across iOS, macOS, Windows, Android, Web, CLI, and Library targets.

It combines an edge-rendered storefront (inspired by modern app store layouts) with a built-in administrative dashboard, direct R2 binary hosting, tracked external release links (including one-click GitHub Releases sync), Google OAuth user reviews, Progressive Web App (PWA) support, and a dynamic AltStore/SideStore JSON source feed.

## Why PhoLabs?

- **Edge SSR for discoverability:** Pages are server-rendered by Astro 5 on Cloudflare Workers directly from Cloudflare D1, emitting semantic metadata, Open Graph cards, JSON-LD (`WebSite`, `ItemList`, `SoftwareApplication`), `/sitemap.xml`, and `/robots.txt`.
- **Hybrid distribution:** Host release binaries directly in Cloudflare R2 (including multipart uploads for files >= 90 MB) or link to external URLs such as GitHub Releases while retaining centralized download counting via `/api/download/:releaseId`.
- **Zero external database servers to maintain:** Runs entirely on Cloudflare Workers, D1 (SQLite at the edge), and R2 object storage.
- **Built-in management without redeploys:** Manage apps, display ordering, screenshots, visual gradient themes, releases, user accounts, community reviews, orphan storage cleanup, and site settings from `/admin`.

## Key Features

### Public Storefront (`/`, `/projects/:slug`)
- **App Store / Play Store-inspired Flat UI:** Responsive left sidebar (desktop) and floating bottom tab bar (mobile) with Light/Dark theme persistence and Astro View Transitions.
- **Catalog & Discovery:** Instant search, platform filtering (`iOS`, `macOS`, `Windows`, `Web / CLI`), updates timeline (`/?tab=updates`), and *Most Downloaded* / *Top Rated* sections.
- **Rich App Detail Pages:** Dark header banner, multi-screenshot carousel with full-viewport portal lightbox, Markdown descriptions, version history accordion, and related apps.
- **Community Ratings & Reviews:** Google OAuth 2.0 sign-in, 5-star rating distribution, device-type filters (`phone`, `desktop`, `tablet`), editable user reviews, and helpfulness voting.
- **AltStore / SideStore Integration:** Auto-generated `/source.json` feed for live iOS releases.
- **Installable PWA:** Separate web app manifests for public users (`/manifest.webmanifest`) and administrators (`/manifest-admin.webmanifest`), backed by a service worker (`public/sw.js`) and offline fallback page (`public/offline.html`).

### Admin Dashboard (`/admin/*`)
- **Overview Analytics:** Download totals, active app/release counts, per-app download & rating breakdown, recent reviews, and R2 storage quota meter.
- **Fullscreen Split Project Editor:** Edit metadata, pick accent gradients visually, drag-and-drop icons, 16:9 covers, and up to 12 screenshots while watching a live desktop/mobile preview side-by-side.
- **Hybrid Release Manager:** Upload release artifacts directly (single-request < 95 MB or multipart chunked upload >= 90 MB), attach external URLs, or fetch latest public release metadata and assets directly from a project's GitHub repository.
- **Community & Storage Moderation:** Manage Google-authenticated users, filter and moderate reviews by app/rating/keyword, and scan/clean unreferenced R2 objects.
- **CI/CD Upload Endpoint:** Publish automated builds from GitHub Actions or other CI pipelines via `POST /api/ci/releases` authenticated with a Bearer token.

## Architecture Overview

```mermaid
flowchart LR
  User["Browser / PWA / AltStore"] --> Edge["Cloudflare Worker<br/>(Astro 5 SSR + Hono API)"]
  Admin["Admin Dashboard (/admin)"] --> Edge
  CI["CI/CD Pipeline"] --> Edge

  Edge --> D1[("Cloudflare D1<br/>projects, releases, users,<br/>reviews, site_settings")]
  Edge --> R2[("Cloudflare R2<br/>icons, covers, screenshots,<br/>release binaries")]
  Edge -. "OAuth 2.0" .-> Google["Google Identity"]
  Edge -. "Latest release sync" .-> GitHub["GitHub Releases API"]
```

For request lifecycles, database schema, and authentication flows, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Technology Stack

| Layer | Technology |
|---|---|
| Framework & SSR | Astro `5.18`, `@astrojs/cloudflare`, React `19`, React Router `7` |
| Styling & UI | Tailwind CSS `4`, `@ui-sdk/react`, Lucide React |
| Backend API & Validation | Hono `4`, Zod `4`, Marked `15` |
| Runtime & Storage | Cloudflare Workers (`nodejs_compat`), Cloudflare D1, Cloudflare R2 |
| Language & Tooling | TypeScript `5.8`, Wrangler `4.172` |

## Prerequisites

- **Node.js** 20+ (developed and verified on Node.js `v22.13.1`) and **npm**
- A **Cloudflare** account with Workers, D1, and R2 enabled (required only for remote deployment; local development runs via Wrangler's local simulator)
- *(Optional)* A **Google Cloud OAuth 2.0** Web Client ID and Secret to enable public user sign-in and app reviews

## Quick Start

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/phohoccode/PhoLabs.git
   cd PhoLabs
   npm install
   ```

2. **Initialize local environment secrets (`.dev.vars`):**

   Generate a fresh `.dev.vars` file with a PBKDF2-SHA256 hashed admin password and random session/CI secrets:

   ```bash
   node scripts/init-dev-vars.mjs admin "your-strong-password"
   ```

   Or copy `.dev.vars.example` to `.dev.vars` and generate a hash manually:

   ```bash
   cp .dev.vars.example .dev.vars
   node scripts/hash-password.mjs "your-strong-password"
   ```

   > To enable Google sign-in locally, also add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.dev.vars` (never commit `.dev.vars`).

3. **Apply local D1 database migrations:**

   ```bash
   npm run db:migrate:local
   ```

4. **Start the development server:**

   ```bash
   npm run dev
   ```

   - Public storefront: `http://localhost:4321/`
   - Admin dashboard: `http://localhost:4321/admin`
   - AltStore feed: `http://localhost:4321/source.json`

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Astro local dev server with Cloudflare platform proxy |
| `npm run build` | Build production SSR Worker bundle and static assets into `dist/` |
| `npm run preview` | Build and preview locally using `wrangler dev` |
| `npm run deploy` | Build and deploy to Cloudflare Workers via `wrangler deploy` |
| `npm run typecheck` | Run TypeScript checks across `tsconfig.json` and `tsconfig.worker.json` |
| `npm run db:migrate:local` | Apply pending D1 SQL migrations to the local database |
| `npm run db:migrate:remote` | Apply pending D1 SQL migrations to the production Cloudflare D1 database |
| `npm run cf-typegen` | Regenerate `worker-configuration.d.ts` from `wrangler.jsonc` |

## Configuration Summary

Runtime secrets are read from `.dev.vars` in local development and Cloudflare Workers Secrets in production:

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_USERNAME` | Yes | Administrator login username |
| `ADMIN_PASSWORD_HASH` | Recommended | PBKDF2-SHA256 hash (`pbkdf2_sha256$100000$<salt>$<hash>`) generated by `scripts/hash-password.mjs` |
| `ADMIN_PASSWORD` | Fallback | Plaintext fallback if `ADMIN_PASSWORD_HASH` is unset (constant-time SHA-256 compared) |
| `SESSION_SECRET` | Yes | Random secret (64+ hex chars recommended) used to sign HMAC-SHA256 session cookies |
| `CI_TOKEN` | Optional | Bearer token protecting `POST /api/ci/releases` |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Client ID for user reviews |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth 2.0 Client Secret for user reviews |

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Cloudflare provisioning, OAuth redirect URI setup, and GitHub Actions integration.

## Project Structure

```text
PhoLabs/
├── migrations/          # Sequential Cloudflare D1 SQL migrations (0001..0005)
├── public/              # Static assets, PWA manifests, service worker, icons, offline page
├── scripts/             # Utility scripts for PBKDF2 password hashing and .dev.vars setup
├── src/
│   ├── components/      # Storefront React islands, UI primitives, and /admin modules
│   ├── context/         # Theme, Toast, and Google UserAuth providers
│   ├── layouts/         # BaseLayout.astro (SEO, JSON-LD, PWA registration, View Transitions)
│   ├── lib/             # Typed API client, formatters, safe Markdown renderer, shared types
│   └── pages/           # Astro SSR pages, /api/[...path].ts bridge, /source.json, /sitemap.xml
├── worker/
│   ├── app.ts           # Hono API app, CSRF origin guard, security headers, error handler
│   ├── lib/             # Auth (PBKDF2/HMAC/rate-limit), Google OAuth, D1 helpers, Zod schemas
│   └── routes/          # public, auth, userAuth, reviews, admin, and ci route handlers
├── astro.config.mjs     # Astro + Cloudflare adapter + Tailwind Vite configuration
└── wrangler.jsonc       # Cloudflare Worker, D1, R2, and observability bindings
```

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md) — System design, data model, authentication, and upload/download flows
- [API Reference](docs/API_REFERENCE.md) — Public, review, admin, CI/CD, and feed endpoints
- [Deployment & Self-Hosting](docs/DEPLOYMENT.md) — Local setup, Cloudflare provisioning, OAuth setup, and CI automation
- [Changelog](CHANGELOG.md) — Notable project changes
- [Contributing](CONTRIBUTING.md) — Development workflow and pull request guidelines
- [Security Policy](SECURITY.md) — Security architecture and vulnerability reporting
- [Third-Party Notices](THIRD_PARTY_NOTICES.md) — Direct dependencies and their verified SPDX licenses

## Known Limitations

- **No automated test suite yet:** Verification currently relies on `npm run typecheck`, build validation, and manual/API smoke testing.
- **UI copy language:** The web interface (storefront and admin dashboard) is currently localized in Vietnamese only; multi-language i18n is not implemented.
- **Direct upload size ceiling:** Single-request uploads are capped at 95 MB (`MAX_DIRECT_RELEASE_BYTES`); larger files use the chunked multipart upload flow in `/admin/releases` (not available on `/api/ci/releases`).
- **GitHub release sync rate limits:** Unauthenticated GitHub API requests from `GET /api/admin/github/latest-release` are subject to GitHub's public IP rate limits and only work for public repositories.

## Contributing

Contributions, bug reports, and documentation improvements are welcome. Please review [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or pull request.

## Security

Please review [SECURITY.md](SECURITY.md) before reporting a security vulnerability or deploying to production. Do not disclose credentials, secrets, or sensitive vulnerability details in public issues.

## License

> **Notice:** This repository does not currently include a top-level `LICENSE` file or a `license` field in `package.json`. Until the repository maintainer adds an explicit license file, standard copyright defaults apply to the repository source code. (Individual apps cataloged inside PhoLabs display their own per-project license metadata.)
