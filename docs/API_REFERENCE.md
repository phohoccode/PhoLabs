# API Reference

All REST endpoints are mounted under `/api` by `worker/app.ts` and bridged from Astro via `src/pages/api/[...path].ts`. Mutating cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) enforce a same-origin `Origin` header check (exempting Bearer-authenticated `/api/ci/*` routes).

---

## 1. Public Storefront & Feeds

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/site` | Public | Returns site settings, visible projects with latest release & rating stats, hero projects, and aggregate metrics (`Cache-Control: public, max-age=15`). |
| `GET` | `/api/projects/:slug` | Public | Returns a single visible project, its non-draft releases, and site settings. |
| `GET` | `/api/releases` | Public | Lists visible releases (`live`/`plan`). Supports `?platform=all\|ios\|macos\|windows\|android\|web-cli` and `?status=all\|live\|plan`. |
| `GET` | `/api/download/:releaseId` | Public | Increments `download_count` and either streams the R2 artifact or issues a `302` redirect to `external_url` / `r2_public_domain`. |
| `GET` | `/api/media/*` | Public | Serves uploaded images from `media/*` keys in R2 with `ETag` (`304`) and immutable caching. |
| `GET` | `/source.json` | Public | AltStore / SideStore JSON source feed for live iOS releases. |
| `GET` | `/sitemap.xml` | Public | Dynamic XML sitemap of visible projects. |
| `GET` | `/robots.txt` | Public | Crawler rules disallowing `/admin`, `/api/admin/`, and `/api/auth/`. |

---

## 2. Public User Authentication (Google OAuth 2.0)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/auth/user/me` | Optional user cookie | Returns `{ authenticated, configured, user? }` with `Cache-Control: no-store, private`. |
| `GET` | `/api/auth/google` | Public | Starts Google OAuth 2.0 login. Accepts relative `?redirect=/projects/slug`. |
| `GET` | `/api/auth/google/callback` | OAuth state cookie | Verifies signed state, exchanges authorization code, upserts user in D1, sets `pholabs_user_session`. |
| `POST` | `/api/auth/user/logout` | User cookie | Clears `pholabs_user_session`. |

---

## 3. Community Ratings & Reviews

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/projects/:slug/reviews` | Optional user cookie | Returns `{ summary, reviews, myReview }`. Supports `?device=phone\|desktop\|tablet`. |
| `POST` | `/api/projects/:slug/reviews` | User cookie | Creates or updates the signed-in user's review (1 per app). Body: `{ rating: 1..5, device_type, comment }`. |
| `DELETE` | `/api/projects/:slug/reviews/me` | User cookie | Deletes the signed-in user's review for the specified app. |
| `POST` | `/api/reviews/:reviewId/vote` | User cookie | Votes a review helpful/not helpful (clicking the same value toggles it off). Body: `{ helpful: boolean }`. |

---

## 4. Administrator Authentication

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/auth/me` | Optional admin cookie | Returns `{ authenticated, username?, expiresAt? }`. |
| `POST` | `/api/auth/login` | Public (rate-limited) | Body: `{ username, password }`. Sets `phohoccode_session` cookie on success; returns `429` after 8 failures in 15 minutes. |
| `POST` | `/api/auth/logout` | Admin cookie | Clears `phohoccode_session`. |

---

## 5. Administrator Management (`/api/admin/*`)

All `/api/admin/*` endpoints require a valid `phohoccode_session` cookie (`401` otherwise).

### Overview, Users & Reviews

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/overview` | Returns dashboard stats, per-app download/rating analytics, recent reviews, and R2 storage totals. |
| `GET` | `/api/admin/users` | Lists Google users with review counts and average rating. Supports `?q=<search>`. |
| `DELETE` | `/api/admin/users/:id` | Permanently deletes a user account and cascaded reviews/votes. |
| `GET` | `/api/admin/reviews` | Lists reviews with summary distribution. Supports `?project_id=`, `?rating=1..5`, `?device=`, `?q=`. |
| `DELETE` | `/api/admin/reviews/:id` | Permanently deletes a review. |

### Projects & Media

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/projects` | Lists all projects (including drafts/hidden) with release counts and total downloads. |
| `POST` | `/api/admin/projects` | Creates a new project (validated by `createProjectSchema`). |
| `PATCH` | `/api/admin/projects/:id` | Updates project fields, media keys, `screenshot_keys` (max 12), visibility, or gradient. |
| `DELETE` | `/api/admin/projects/:id` | Deletes a project. Pass `?deleteR2=true` to also delete unreferenced R2 media and release files. |
| `POST` | `/api/admin/projects/reorder` | Persists display ordering via `{ orderedIds: number[] }`. |
| `POST` | `/api/admin/media` | `multipart/form-data` (`file`, `slug`, `kind=icon\|cover\|screenshot`). Max 10 MB; returns `{ key, url, size }` (`201`). |

### Releases & GitHub Sync

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/releases` | Lists all releases joined with project metadata. |
| `GET` | `/api/admin/github/latest-release` | Fetches latest public release metadata and downloadable assets for `?repo=https://github.com/<owner>/<repo>`. |
| `POST` | `/api/admin/releases` | Creates a `plan`/`draft` release OR a `live` release backed by `external_url`. |
| `POST` | `/api/admin/releases/upload` | Single-request `multipart/form-data` release upload (`< 95 MB`) directly to R2 + D1. |
| `POST` | `/api/admin/releases/multipart/start` | Starts an R2 multipart upload; returns `{ uploadId, key, fileName }`. |
| `PUT` | `/api/admin/releases/multipart/part` | Uploads a single chunk with query params `?key=...&uploadId=...&partNumber=1`. |
| `POST` | `/api/admin/releases/multipart/complete` | Completes multipart upload in R2 and inserts the D1 release record. |
| `POST` | `/api/admin/releases/multipart/abort` | Aborts an in-progress R2 multipart upload. |
| `PATCH` | `/api/admin/releases/:id` | Updates `version`, `channel`, `status`, `is_latest`, `external_url`, `file_name`, `file_size_bytes`, or `changelog_md`. |
| `DELETE` | `/api/admin/releases/:id` | Deletes a release and cleans up its R2 object if unreferenced. |

### Storage Explorer & Site Settings

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/r2/orphans` | Lists all R2 objects, folder summaries, and flags objects not referenced by any project or release. |
| `DELETE` | `/api/admin/r2/object` | Deletes specified R2 keys (`{ keys: string[] }`, 1–100 keys per call). |
| `GET` | `/api/admin/settings` | Fetches current `site_settings`. |
| `PUT` | `/api/admin/settings` | Updates `site_settings` (`site_name`, `hero_badge`, `hero_title`, `hero_subtitle`, `github_url`, `footer_text`, `r2_public_domain`). |

---

## 6. CI/CD Release Upload (`/api/ci/releases`)

Authenticated using `Authorization: Bearer <CI_TOKEN>` (returns `503` if `CI_TOKEN` is unset, `401` on invalid token). Accepts `multipart/form-data` up to **95 MB**:

| Field | Required | Description |
|---|---|---|
| `project_slug` | Yes | Target project slug (e.g. `iclipvault`) |
| `version` | Yes | Version string (e.g. `2.2.0`) |
| `file` | Yes | Release binary (max 95 MB) |
| `channel` | No | `stable` (default), `beta`, or `nightly` |
| `is_latest` | No | `"true"` (default) or `"false"` |
| `changelog_md` | No | Release notes in Markdown |
| `sha256` | No | Precomputed 64-char hex SHA-256 (computed server-side if omitted) |

**Example:**

```bash
curl -X POST "https://ipa.phodev.xyz/api/ci/releases" \
  -H "Authorization: Bearer $CI_TOKEN" \
  -F "project_slug=iclipvault" \
  -F "version=2.2.0" \
  -F "channel=stable" \
  -F "is_latest=true" \
  -F "changelog_md=Automated build from GitHub Actions" \
  -F "file=@./build/IClipVault-2.2.0.ipa"
```
