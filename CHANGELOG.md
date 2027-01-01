# Changelog

All notable changes to **PhoLabs** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). No versioned Git tags have been published yet; all work on `main` and in the active working tree is tracked under **Unreleased**.

## [Unreleased]

### Added
- **Hybrid release distribution (local working tree, pending commit):**
  - D1 migration `0005_release_external_url.sql` adding `external_url` to `releases`.
  - Tracked `302` redirect downloads via `GET /api/download/:releaseId` for external links (preserving download counts and `/source.json` inclusion).
  - One-click GitHub release metadata & asset fetcher (`GET /api/admin/github/latest-release`) with asset picker and sync status indicator in `/admin/releases`.
- **Fullscreen split project editor & visual tools (local working tree, pending commit):**
  - Split-screen project editor with live Desktop/Mobile preview (`ProjectLivePreview`) and `GradientPicker` with 10 presets, custom 2-color pickers, and angle slider.
  - Full drag-and-drop image upload support across icon, 16:9 cover, and multi-screenshot gallery zones.
- **PWA & Brand Identity (`a78ca69`):**
  - Brand icon assets (`public/icons/`, `public/favicon.svg`) and dual PWA manifests (`manifest.webmanifest` for storefront, `manifest-admin.webmanifest` for `/admin`) backed by `public/sw.js` and `public/offline.html`.
- **Expanded Admin Dashboard (`a78ca69`):**
  - Fixed left sidebar layout with dedicated Overview analytics (`AdminOverviewTab`), Google Users management (`AdminUsersTab`), and Community Reviews moderation (`AdminReviewsTab`), plus split-screen Admin Login (`AdminLoginPage`).
- **Google OAuth Reviews, Multi-Screenshots & Animations (`51aa020`):**
  - D1 migration `0004_pholabs_reviews_gallery.sql` adding `screenshots_json`, `users`, `reviews`, and `review_votes`.
  - Google OAuth 2.0 authentication (`/api/auth/google*`, `/api/auth/user/me`), 5-star rating distribution, device filters, and helpful voting.
  - Multi-screenshot gallery carousel with lightbox on `/projects/:slug` and Astro View Transitions.
- **App Store / Play Store Storefront & Lightweight UI (`65ca929`):**
  - Storefront redesign (`StoreShell`, `PlayStoreApp`, `ProjectDetailStoreApp`) built directly on `@ui-sdk/react` + Tailwind CSS v4, with Astro 5 SSR, Cloudflare D1/R2, Hono API, and AltStore `/source.json` feed.
- **Documentation & Community Standards:**
  - Bilingual `README.md` / `README.vi.md`, `docs/ARCHITECTURE.md`, `docs/API_REFERENCE.md`, `docs/DEPLOYMENT.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `THIRD_PARTY_NOTICES.md`, and `.github/` issue & PR templates.

### Changed
- Standardized all user-facing UI labels, admin options, PWA manifests, and API error messages to clean Vietnamese without parenthetical English suffixes (local working tree, pending commit).
- Replaced remaining native `window.confirm` release deletion prompt with `UiAlertDialog` (local working tree, pending commit).
- Refined homepage discover layout with Flat UI and 2-row *Most Downloaded* / *Top Rated* sections (local working tree, pending commit).

### Fixed
- Fixed HTTP 500 R2 upload errors (`Provided readable stream must have a known length`) in `worker/routes/admin.ts` and `worker/routes/ci.ts` by buffering small uploads and using `FixedLengthStream` where supported (local working tree, pending commit).
- Fixed HTTP 500 media/download read errors in local dev (`Cannot stringify arbitrary non-POJOs`) by reading `object.httpMetadata` directly instead of calling `object.writeHttpMetadata(headers)` across Wrangler's proxy boundary (local working tree, pending commit).
- Fixed screenshot lightbox clipping behind header/sidebar by rendering via `createPortal(..., document.body)` and added `ResizeObserver` + `onLoad` tracking for carousel scroll arrows (local working tree, pending commit).
- Fixed `UiDialog` top-layer centering and body-only scrolling across desktop and mobile viewports (local working tree, pending commit).
