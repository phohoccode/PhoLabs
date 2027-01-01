# Architecture Guide

This document describes the verified runtime architecture, data model, authentication flows, and media/release handling of **PhoLabs**, based directly on the current codebase (`src/`, `worker/`, `migrations/`, and `wrangler.jsonc`).

---

## 1. High-Level System Topology

PhoLabs deploys as a single Cloudflare Worker (`ipa-phodev-hub`) built with **Astro 5** (`output: "server"`, `@astrojs/cloudflare`). Static client bundles, PWA assets, and icons are served via the `ASSETS` binding, while SSR routes and `/api/*` requests execute inside the Worker isolate with direct access to **Cloudflare D1** (`DB`) and **Cloudflare R2** (`RELEASES_BUCKET`).

```mermaid
flowchart TD
  Client["Web Browser / Installed PWA / AltStore"]

  subgraph CF["Cloudflare Edge (Worker: ipa-phodev-hub)"]
    Assets["Static Assets (dist/)<br/>JS bundles, CSS, icons, sw.js"]
    AstroSSR["Astro 5 SSR Pages<br/>/, /projects/:slug, /admin/*<br/>/source.json, /sitemap.xml, /robots.txt"]
    ApiBridge["src/pages/api/[...path].ts"]
    Hono["Hono API App (worker/app.ts)<br/>CSRF Origin Guard + Security Headers"]
    D1[("Cloudflare D1<br/>pholabs-hub-db")]
    R2[("Cloudflare R2<br/>pholabs-releases")]
  end

  Google["Google OAuth 2.0 & OIDC"]
  GitHub["GitHub Releases REST API"]

  Client --> Assets
  Client --> AstroSSR
  Client --> ApiBridge
  ApiBridge --> Hono

  AstroSSR --> D1
  Hono --> D1
  Hono --> R2
  Hono -. "Login & userinfo" .-> Google
  Hono -. "Latest release sync" .-> GitHub
```

### Rendering Strategy

| Route Pattern | Handler | Rendering Mode |
|---|---|---|
| `/` | `src/pages/index.astro` | Edge SSR from D1 + hydrated React Island (`PlayStoreApp`) |
| `/projects/[slug]` | `src/pages/projects/[slug].astro` | Edge SSR from D1 + JSON-LD + hydrated React Island (`ProjectDetailStoreApp`) |
| `/admin`, `/admin/*` | `src/pages/admin/index.astro`, `[...slug].astro` | `noindex` shell + `client:only="react"` SPA (`AdminApp` via React Router 7) |
| `/api/*` | `src/pages/api/[...path].ts` -> `worker/app.ts` | Hono REST API with Zod v4 request validation |
| `/source.json` | `src/pages/source.json.ts` | Dynamic AltStore / SideStore JSON source feed |
| `/sitemap.xml`, `/robots.txt` | `src/pages/sitemap.xml.ts`, `robots.txt.ts` | Dynamic SEO endpoints (excluding `/admin` and `/api/admin`) |

---

## 2. Database Schema (Cloudflare D1)

The SQLite schema is managed through sequential migrations in `migrations/` (`0001_initial.sql` through `0005_release_external_url.sql`):

```mermaid
erDiagram
  site_settings {
    TEXT key PK
    TEXT value
    TEXT updated_at
  }

  projects {
    INTEGER id PK
    TEXT slug UK
    TEXT name
    TEXT tagline
    TEXT description_md
    TEXT platform
    TEXT tags_json
    TEXT status
    TEXT layout
    INTEGER featured_in_hero
    TEXT repo_url
    TEXT license
    TEXT icon_key
    TEXT cover_key
    TEXT screenshots_json
    TEXT accent_gradient
    INTEGER sort_order
    INTEGER is_visible
    TEXT created_at
    TEXT updated_at
  }

  releases {
    INTEGER id PK
    INTEGER project_id FK
    TEXT version
    TEXT channel
    TEXT status
    INTEGER is_latest
    TEXT r2_key
    TEXT external_url
    TEXT file_name
    INTEGER file_size_bytes
    TEXT sha256
    TEXT changelog_md
    INTEGER download_count
    TEXT released_at
  }

  users {
    INTEGER id PK
    TEXT google_sub UK
    TEXT email
    TEXT name
    TEXT avatar_url
    TEXT created_at
    TEXT updated_at
  }

  reviews {
    INTEGER id PK
    INTEGER project_id FK
    INTEGER user_id FK
    INTEGER rating
    TEXT device_type
    TEXT comment
    INTEGER helpful_count
    TEXT created_at
    TEXT updated_at
  }

  review_votes {
    INTEGER review_id PK,FK
    INTEGER user_id PK,FK
    INTEGER is_helpful
    TEXT created_at
  }

  login_rate_limits {
    TEXT client_key PK
    INTEGER failed_count
    INTEGER first_failed_at
    INTEGER blocked_until
  }

  projects ||--o{ releases : "has releases"
  projects ||--o{ reviews : "receives reviews"
  users ||--o{ reviews : "writes (1 per app)"
  reviews ||--o{ review_votes : "voted on"
  users ||--o{ review_votes : "casts helpful vote"
```

---

## 3. Dual Authentication Architecture

PhoLabs keeps administrator authentication and public community authentication completely isolated with separate cookie names, signing domains, and TTLs.

### 3.1 Administrator Session (`/api/auth/login`, `/api/admin/*`)
- **Credentials:** Verified in `worker/lib/auth.ts` using constant-time SHA-256 comparison for `ADMIN_USERNAME` and **PBKDF2-SHA256** (`100,000` iterations, Web Crypto API) against `ADMIN_PASSWORD_HASH` (or constant-time fallback against `ADMIN_PASSWORD`).
- **Rate Limiting:** Persisted in D1 (`login_rate_limits`). After **8 failed attempts** within 15 minutes from a client key, logins are blocked for 15 minutes (`HTTP 429` with `Retry-After`).
- **Session Cookie:** `phohoccode_session`, `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, signed with HMAC-SHA256 using `SESSION_SECRET`, **24-hour TTL**.

### 3.2 Public User Session via Google OAuth 2.0 (`/api/auth/google*`)
```mermaid
sequenceDiagram
  actor User
  participant Worker as PhoLabs Worker
  participant Google as Google OAuth 2.0
  participant D1 as Cloudflare D1

  User->>Worker: GET /api/auth/google?redirect=/projects/slug
  Worker-->>User: 302 Redirect to Google + Set-Cookie(pholabs_oauth_state, 10m)
  User->>Google: Authenticate & consent (openid email profile)
  Google-->>User: 302 Redirect to /api/auth/google/callback?code=...&state=...
  User->>Worker: GET /api/auth/google/callback
  Worker->>Worker: Verify signed state cookie matches query state
  Worker->>Google: POST oauth2.googleapis.com/token (code exchange)
  Google-->>Worker: access_token
  Worker->>Google: GET openidconnect.googleapis.com/v1/userinfo
  Google-->>Worker: sub, email, name, picture
  Worker->>D1: Upsert into users (ON CONFLICT google_sub)
  Worker-->>User: Set-Cookie(pholabs_user_session, 30d) + clear state cookie + 302 Redirect
```

- **Compact Cookie:** `pholabs_user_session` stores only `{ kind: "user", uid, iat, exp }` signed with a domain-separated key (`pholabs-user:${SESSION_SECRET}`), **30-day TTL**. User profile data (`name`, `email`, `avatar_url`) is hydrated fresh from D1 on SSR and via `GET /api/auth/user/me` (`Cache-Control: no-store, private`).

---

## 4. Media & Hybrid Release Distribution

### Media Assets (`POST /api/admin/media`, `GET /api/media/*`)
- Accepted MIME types: `image/png`, `image/jpeg`, `image/webp`, `image/avif`, `image/svg+xml`, `image/gif` up to **10 MB**.
- Stored under `media/<slug>/<kind>-<timestamp>-<rand>.<ext>` in R2 and served through `/api/media/*` with `ETag`, `304 Not Modified`, `X-Content-Type-Options: nosniff`, and immutable cache headers (`max-age=31536000`).

### Hybrid Release Downloads (`GET /api/download/:releaseId`)
Each release can deliver binaries through either of two sources:
1. **Direct R2 Hosting (`r2_key`):**
   - Files `< 95 MB` upload in a single request (`POST /api/admin/releases/upload` or `POST /api/ci/releases`).
   - Files `>= 90 MB` in `/admin/releases` use Cloudflare R2 multipart uploads in 10 MB chunks (`/api/admin/releases/multipart/*`).
   - Served either via direct R2 stream (with `Content-Disposition: attachment`) or a `302` redirect when `r2_public_domain` is configured in site settings.
2. **External URL / GitHub Releases (`external_url`):**
   - Stored via `POST /api/admin/releases` or `PATCH /api/admin/releases/:id`, optionally pre-filled by `GET /api/admin/github/latest-release`.
   - `GET /api/download/:releaseId` increments `releases.download_count` asynchronously via `executionCtx.waitUntil(...)` and responds with a `302` redirect to `external_url`.

---

## 5. Progressive Web App (PWA) & Caching

`public/sw.js` uses three distinct caching strategies:
- **`/api/*`:** Network-only (never cached, preserving fresh auth, reviews, and admin mutations).
- **Static assets** (`/icons/*`, `/_astro/*`, CSS/JS/fonts): Cache-first with background network fill.
- **HTML navigations:** Network-first with fallback to cache and finally `public/offline.html`.
- `src/layouts/BaseLayout.astro` dynamically selects `/manifest-admin.webmanifest` for `/admin/*` routes and `/manifest.webmanifest` for public routes.
