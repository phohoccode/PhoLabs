# Security Policy

## Supported Versions

PhoLabs is currently maintained on the `main` branch. Security fixes are applied to the latest state of `main`.

| Version / Branch | Supported |
|---|---|
| `main` (latest) | Yes |
| Older commits | No |

---

## Reporting a Vulnerability

Please **do not** report suspected security vulnerabilities through public GitHub issues, pull requests, or public discussions.

Instead, report vulnerabilities privately through **GitHub Security Advisories** (if enabled on the repository):

- Navigate to the repository's **Security** tab -> **Report a vulnerability** (`https://github.com/phohoccode/PhoLabs/security/advisories/new`).

If private vulnerability reporting is not enabled yet, open a minimal issue asking the maintainer for a private contact channel **without** disclosing technical exploit details, credentials, or proof-of-concept payloads.

When submitting a report, please include:
- A clear description of the vulnerability and its potential impact.
- Affected routes, files, or components.
- Minimal steps to reproduce the issue.

> *Note: No guaranteed response SLA or bug bounty program is currently offered.*

---

## Implemented Security Controls

The following mechanisms are implemented in the current codebase (`worker/` and `src/`):

- **Administrator authentication (`worker/lib/auth.ts`):**
  - Supports **PBKDF2-SHA256** (`100,000` iterations, 16-byte random salt, 32-byte derived key) via `ADMIN_PASSWORD_HASH`, with constant-time `timingSafeEqual` comparisons.
  - Signed `HttpOnly`, `SameSite=Lax` (`Secure` on HTTPS) session cookies (`phohoccode_session`, 24-hour TTL) using HMAC-SHA256.
  - Persistent D1 login rate limiting (`login_rate_limits`): blocks a client key for 15 minutes after 8 failed attempts within 15 minutes.
- **Google OAuth 2.0 user authentication (`worker/lib/userAuth.ts`, `worker/routes/userAuth.ts`):**
  - Signed short-lived OAuth state cookie (`pholabs_oauth_state`, 10-minute TTL) verified against callback `state` to mitigate login CSRF.
  - Sanitized relative redirect paths (`sanitizeRedirectPath`) to prevent open redirects.
  - Domain-separated HMAC signing key for compact `HttpOnly` user session cookies (`pholabs_user_session`, 30-day TTL).
- **CSRF & HTTP hardening (`worker/app.ts`):**
  - Same-origin `Origin` header enforcement on cookie-authenticated mutating API requests (`POST`, `PUT`, `PATCH`, `DELETE`).
  - `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` response headers.
- **Input & storage validation (`worker/lib/validation.ts`, `src/lib/markdown.ts`):**
  - Strict Zod v4 schemas for API payloads and strict R2 key validation (`isSafeR2Key`) rejecting path traversal (`..`), backslashes, and control characters.
  - External download URLs validated strictly for `http:` / `https:` schemes (`isValidHttpUrl`).
  - Markdown rendering sanitizes HTML output (`renderSafeMarkdown`).
- **CI/CD isolation (`worker/routes/ci.ts`):**
  - Protected by constant-time Bearer token comparison against `CI_TOKEN`; returns `503` when `CI_TOKEN` is unset.

---

## Operator & Self-Hosting Recommendations

- Always configure `ADMIN_PASSWORD_HASH` (generated via `node scripts/hash-password.mjs`) rather than plaintext `ADMIN_PASSWORD` in production.
- Use a strong random `SESSION_SECRET` (at least 64 hex characters).
- Never commit `.dev.vars` or put secrets inside `wrangler.jsonc`.
- Serve production traffic exclusively over HTTPS so session cookies include the `Secure` attribute.
- Note that `public/sw.js` excludes `/api/*` from caching so authenticated responses are not stored in the Cache Storage API.

---

## Privacy & Data Storage

- **Anonymous visitors:** No third-party tracking scripts or advertising SDKs are bundled. Download counts increment aggregate counters on `releases` rows.
- **Google-signed-in users:** When a user chooses to sign in with Google to leave reviews, PhoLabs stores their Google `sub`, display name, email, and avatar URL in the D1 `users` table, along with their submitted reviews and helpful votes. Administrators can delete user accounts (which cascades to delete associated reviews and votes) from `/admin/users`.
- **Cloudflare observability:** `wrangler.jsonc` enables Cloudflare Workers logs (`head_sampling_rate: 1`) and traces (`head_sampling_rate: 0.1`); operators should review Cloudflare retention settings according to their privacy requirements.
