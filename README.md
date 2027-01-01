# ipa.phodev.xyz — Open Source Hub (Astro SSR + Cloudflare Workers + D1 + R2)

Nền tảng trưng bày và phân phối ứng dụng mã nguồn mở chuẩn thiết kế Apple (Light/Dark Mode), chạy 100% serverless trên Cloudflare:

- **SEO & SSR:** **Astro 5** (`@astrojs/cloudflare`, `output: "server"`) render trực tiếp tại Edge từ Cloudflare D1, tích hợp sẵn `<title>`, `<meta description>`, Open Graph, Twitter Card, **JSON-LD (`WebSite`, `ItemList`, `SoftwareApplication`)**, **`/sitemap.xml`** động và **`/robots.txt`** (`noindex` cho `/admin`).
- **API & Auth:** **Hono** + **Zod v4** + **PBKDF2 / HMAC-SHA256 HttpOnly Cookie** + D1 login rate-limiting.
- **Lưu trữ & CSDL:** **Cloudflare D1** (`pholabs-hub-db`) + **Cloudflare R2** (`pholabs-releases`, 0đ phí egress).
- **Quản trị `/admin`:** React Island đầy đủ — Thêm/sửa/ẩn/xóa/kéo-thả sắp xếp dự án, upload icon & cover lên R2, upload release tự tính `SHA-256` trên trình duyệt (hỗ trợ cả Multipart Upload ≥ 90 MB), R2 Explorer dọn file mồ côi, và Cài đặt Trang chủ tức thì.

## Chạy Local Development

1. Cài dependencies:
   ```bash
   npm install
   ```
2. Sao chép `.dev.vars.example` thành `.dev.vars` (không commit `.dev.vars`):
   ```bash
   cp .dev.vars.example .dev.vars
   ```
   Tạo hash PBKDF2 an toàn cho `ADMIN_PASSWORD_HASH`:
   ```bash
   node scripts/hash-password.mjs "mat-khau-manh-cua-ban"
   ```
3. Chạy migration & seed dữ liệu mẫu cho D1 local:
   ```bash
   npm run db:migrate:local
   ```
4. Khởi chạy local dev server:
   ```bash
   npm run dev
   ```
   Hoặc chạy bản build sát production nhất bằng Wrangler:
   ```bash
   npm run preview
   ```

## Triển khai lên Cloudflare Workers

1. Chạy migration lên Cloudflare D1 production:
   ```bash
   npm run db:migrate:remote
   ```
2. Nạp Workers Secrets (không bao giờ commit vào Git hoặc `wrangler.jsonc`):
   ```bash
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD_HASH
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put CI_TOKEN
   ```
3. Build & Deploy:
   ```bash
   npm run deploy
   ```
4. Gắn Custom Domain `ipa.phodev.xyz` trong Cloudflare Dashboard → Workers & Pages → `ipa-phodev-hub` → Settings → Domains & Routes.

## Tích hợp GitHub Actions (Tùy chọn)

Đẩy tệp build `.ipa` tự động lên Cloudflare R2 + D1 sau khi CI build xong:

```bash
curl -X POST "https://ipa.phodev.xyz/api/ci/releases" \
  -H "Authorization: Bearer $CI_TOKEN" \
  -F "project_slug=iclipvault" \
  -F "version=2.2.0" \
  -F "channel=stable" \
  -F "is_latest=true" \
  -F "changelog_md=Build tự động từ GitHub Actions" \
  -F "file=@./build/IClipVault-2.2.0.ipa"
```
