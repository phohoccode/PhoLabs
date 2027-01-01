# Open Source Hub (Cloudflare Workers + R2 + D1) — Đặc tả chức năng & Thiết kế UI chuẩn Apple

> **Ngày tạo:** 2027-01-01 (`+07:00`)  
> **Thư mục làm việc:** `d:\Project\Tester`  
> **Tham chiếu giao diện:** `OpenSource_Hub_Apple_Mockup.html` (đã duyệt bố cục Light/Dark Apple, Sticky Glass Navbar, 3-iPhone Hero Stage, Bento Grid, Releases Table, và trang `/admin` tách biệt)  
> **Lưu ý hạ tầng:** Cloudflare dùng **R2** (không phải R3) để lưu trữ object/file release với **0đ phí băng thông tải ra (zero egress)**.

---

## 1. Gợi ý tên Website & Domain

*(Đặt ngắn, dễ nhớ, đọc thuận cả tiếng Việt lẫn tiếng Anh, hợp phong cách Apple tối giản)*

| Nhóm phong cách | Tên gợi ý | Domain ví dụ | Cảm giác thương hiệu |
|---|---|---|---|
| **Tối giản chuẩn Apple** *(Khuyên dùng)* | **PhoLabs** | `pholabs.dev` / `phohoccode.dev` | Ngắn, sạch, như phòng thí nghiệm sản phẩm cá nhân |
| | **PhoApps** | `phoapps.dev` | Trực diện, dễ hiểu khi trưng bày app iOS/Windows |
| | **CraftByPho** | `craft.phohoccode.dev` | Nhấn mạnh sản phẩm tự tay trau chuốt |
| **Gắn thương hiệu cá nhân** | **phohoccode** | `phohoccode.dev` | Đồng bộ username GitHub & Bundle ID (`com.phohoccode.*`) |
| | **PhoForge** | `phoforge.dev` | Chất "xưởng rèn" mã nguồn mở & bản build |
| **Gắn hạ tầng / Release Hub** | **PhoVault** | `vault.phohoccode.dev` | Phù hợp kho lưu trữ `.ipa` / binary / releases trên R2 |
| | **IPackage / IDrop** | `apps.phohoccode.dev` | Đồng bộ tiền tố `I...` với `IClipVault`, `ISwipeClean`, `IDocShield` |

> **Khuyến nghị nhanh:** Giữ tên hiển thị **`phohoccode`** hoặc **`PhoLabs`** cho trang chủ (dễ mở rộng sang app Windows/Web/CLI sau này, không bị bó hẹp ở iOS), còn URL phát hành file trên R2 đặt subdomain sạch như **`dl.phohoccode.dev`** hoặc **`cdn.phohoccode.dev`**.

---

## 2. Kiến trúc hệ thống trên Cloudflare

Toàn bộ website chạy **serverless 100% trên Cloudflare** (gói Free đã dư dùng rất lâu):

- **Frontend + API:** **Cloudflare Workers + Workers Static Assets** (được Cloudflare khuyến nghị cho project mới thay vì Pages; dùng CLI `cf`).
  - *Frontend gợi ý:* **React + Vite + Tailwind CSS** (hoặc **Astro**), build tĩnh ra `dist/` phục vụ qua Workers Static Assets.
- **Lưu trữ file (Artifact / Media):** **Cloudflare R2** (bucket ví dụ `phohoccode-releases`):
  - Lưu file build: `.ipa`, `.zip`, `.dmg`, `.exe`, `.apk`, `SHA256SUMS.txt`.
  - Lưu media cho dự án thêm mới từ `/admin`: icon app, ảnh mockup/screenshot hiển thị ở Bento Grid và Hero Stage.
  - Phục vụ tải trực tiếp qua Worker route `/download/:releaseId` (để **tăng biến đếm lượt tải trong D1** rồi trả stream/redirect từ R2) hoặc qua custom domain R2.
- **Cơ sở dữ liệu động:** **Cloudflare D1** (SQLite quản lý trên edge):
  - Lưu toàn bộ **cấu hình trang chủ, danh sách dự án tùy ý, phiên bản release, lượt tải**.
  - Thêm/sửa/ẩn/xóa/sắp xếp dự án ở `/admin` → cập nhật **ngay lập tức** ngoài Trang chủ, **không cần rebuild hay sửa code**.
- **Bảo vệ `/admin` & API quản trị (Login Form + env/Secrets):**
  - Màn hình đăng nhập **`/admin/login`** thiết kế tối giản chuẩn Apple (form căn giữa, 1 card bo `24px`, icon khóa tinh gọn, Dark/Light đồng bộ).
  - Tài khoản & mật khẩu cấu hình qua biến môi trường (local: **`.dev.vars`**, production: **Workers Secrets**):
    - `ADMIN_USERNAME` — tên đăng nhập admin.
    - `ADMIN_PASSWORD_HASH` *(khuyên dùng — băm PBKDF2/SHA-256 kèm salt)* hoặc `ADMIN_PASSWORD` *(chỉ nên lưu dạng secret, không bao giờ commit vào Git)*.
    - `SESSION_SECRET` — khóa ngẫu nhiên dài (≥ 32 byte) để ký session cookie bằng **HMAC-SHA256** (Web Crypto).
  - So sánh mật khẩu kiểu **constant-time** (chống timing attack), tạo phiên đăng nhập bằng cookie **`HttpOnly; Secure; SameSite=Lax`** (hạn ví dụ 24h), kèm giới hạn thử sai (rate limit / tùy chọn **Cloudflare Turnstile** chống brute-force).
  - Tuyệt đối không nhúng tài khoản/mật khẩu vào frontend bundle (`VITE_*` / client JS).
- **Tự động phát hành từ CI/CD (Tùy chọn):**
  - Endpoint `POST /api/ci/releases` bảo vệ bằng Bearer Token lưu trong **Workers Secrets** để GitHub Actions (`macos-26`) build xong `.ipa` là tự đẩy thẳng lên R2 + ghi vào D1.

---

## 3. Thiết kế giao diện chuẩn Apple (đồng bộ `OpenSource_Hub_Apple_Mockup.html`)

### 3.1. Hệ màu (Light & Dark Mode)
| Token | Light Mode | Dark Mode | Vai trò |
|---|---|---|---|
| `--ap-bg` | `#FFFFFF` | `#000000` | Nền chính |
| `--ap-bg-alt` | `#F5F5F7` | `#0C0C0E` | Nền dải xen kẽ / Footer |
| `--ap-card` | `#F5F5F7` | `#161617` | Nền thẻ Bento |
| `--ap-card-strong` | `#FFFFFF` | `#1C1C1E` | Bảng Releases, Panel nâng cao |
| `--ap-text` | `#1D1D1F` | `#F5F5F7` | Chữ chính |
| `--ap-muted` | `#6E6E73` | `#A1A1A6` | Chữ phụ, nhãn |
| `--ap-border` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.10)` | Viền siêu mảnh |
| `--ap-nav` | `rgba(255,255,255,0.78)` | `rgba(12,12,14,0.76)` | Thanh Navbar kính mờ |
| `--ap-blue` | `#0071E3` | `#2997FF` | **Màu nhấn duy nhất** (CTA, link) |
| `--ap-green` | `#1E8E3E` | `#32D74B` | Trạng thái `Live / R2 Ready` |
| `--ap-amber` | `#B26B00` | `#FFD60A` | Trạng thái `Beta / Kế hoạch` |
| `--ap-red` | `#D93025` | `#FF453A` | Hành động xóa / cảnh báo |

### 3.2. Typography & Quy chuẩn hình khối
- **Font:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif` (hiển thị dấu tiếng Việt đẹp).
- **Tiêu đề lớn:** `font-weight: 700`, `letter-spacing: -0.03em`, `line-height: 1.06`.
- **Số liệu (version, dung lượng, lượt tải, ngày):** `font-variant-numeric: tabular-nums`.
- **Bo góc:** Thẻ Bento `28px`, Modal/Table `24px`, Nút CTA `9999px` (pill), Badge phiên bản `6–8px`.
- **Icon:** **100% SVG nét mảnh đồng bộ** (SF-style / Lucide), **không dùng emoji làm icon UI**.
- **Liquid Glass vừa đủ:** Chỉ dùng `backdrop-filter: saturate(180%) blur(20px)` cho **Navbar nổi** và **badge/pill nổi trên hình mockup**. Giữ nền thẻ nội dung phẳng, tương phản cao.
- **Chuyển động tinh tế:** Fade-up nhẹ khi cuộn vào màn hình, hover ảnh phóng rất nhẹ (`scale(1.02)` trong `0.4s ease-out`).

### 3.3. Bố cục Trang chủ (`/`) — Thứ tự các khối
1. **Sticky Glass Navbar (`52px`):** Logo + tên web • Link neo (`Dự án`, `Releases`, `Kiến trúc`, `GitHub`) • Nút đổi **Light/Dark** • Nút vào **`/admin`**.
2. **Hero Section:**
   - Pill nhãn nhỏ (`Open Source • Powered by Cloudflare Workers & R2`).
   - Tiêu đề lớn & phụ đề ngắn *(chỉnh sửa được từ `/admin`)*.
   - 2 CTA: `Xem dự án` (nút xanh đặc) + `Bản phát hành mới nhất ›` (link).
   - **Stage 3 thiết bị** ở dưới: tự động lấy **top 3 dự án có gắn cờ `featured_in_hero`** trong D1 (hỗ trợ ảnh upload lên R2 hoặc mockup mặc định).
3. **Metric Strip (4 con số Keynote):** Số dự án `Live`, `0đ` phí băng thông R2, `%` Offline/MIT, tổng lượt tải thực tế từ D1.
4. **Bento Grid (động hoàn toàn theo D1):**
   - Dự án đánh dấu `layout = wide` chiếm **12 cột** (thẻ ngang nổi bật: thông tin trái + ảnh mockup phải).
   - Dự án đánh dấu `layout = half` chiếm **6 cột** (2 thẻ song song).
   - Dự án đánh dấu `layout = compact` chiếm **4 cột** (3 thẻ nhỏ cho tiện ích phụ/CLI/library).
   - Bấm vào thẻ mở **Trang chi tiết dự án (`/projects/:slug`)** hoặc modal xem đầy đủ: mô tả dài, ảnh chụp màn hình, lịch sử các phiên bản, nút tải từng bản, checksum `SHA-256`, link GitHub & giấy phép.
5. **Architecture Strip (3 cột):** `Workers + Static Assets` • `Cloudflare R2 Storage` • `Admin Auth (env + Cookie)`.
6. **Releases Section:** Bộ lọc theo **Nền tảng** (`Tất cả`, `iOS`, `macOS`, `Windows`, `Web/CLI`) và trạng thái (`Live`, `Kế hoạch`); mỗi dòng có version, changelog ngắn, ngày phát hành, dung lượng, **copy `SHA-256` 1 chạm**, nút **Tải từ R2**.
7. **Footer tối giản:** Bản quyền, liên kết GitHub, License *(chỉnh sửa được từ `/admin`)*.

---

## 4. Thiết kế cơ sở dữ liệu (Cloudflare D1 — SQL Schema)

```sql
-- 1. Cấu hình chung của Landing Page (chỉnh sửa trực tiếp trong /admin)
CREATE TABLE site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Các key mẫu: site_name, hero_badge, hero_title, hero_subtitle,
--              github_url, footer_text, r2_public_domain

-- 2. Danh sách dự án mã nguồn mở (thêm/sửa/ẩn/xóa/sắp xếp tùy ý)
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,                -- vd: iclipvault
  name TEXT NOT NULL,                       -- vd: IClipVault
  tagline TEXT NOT NULL,                    -- 1 câu ngắn hiện trên Bento card
  description_md TEXT DEFAULT '',           -- Mô tả chi tiết (Markdown) ở /projects/:slug
  platform TEXT NOT NULL DEFAULT 'ios',     -- ios | macos | windows | android | web | cli | lib
  tags_json TEXT DEFAULT '[]',              -- ["SwiftUI","Keyboard","Offline"]
  status TEXT NOT NULL DEFAULT 'live',      -- live | beta | plan | draft | archived
  layout TEXT NOT NULL DEFAULT 'half',      -- wide | half | compact
  featured_in_hero INTEGER DEFAULT 0,       -- 1 = đưa lên stage 3 thiết bị ở Hero
  repo_url TEXT DEFAULT '',                 -- Link GitHub
  license TEXT DEFAULT 'MIT',
  icon_key TEXT DEFAULT '',                 -- Object key ảnh icon trên R2
  cover_key TEXT DEFAULT '',                -- Object key ảnh mockup/cover trên R2
  accent_gradient TEXT DEFAULT '',          -- Tùy chọn màu nền card
  sort_order INTEGER NOT NULL DEFAULT 0,    -- Kéo thả đổi thứ tự ngoài trang chủ
  is_visible INTEGER NOT NULL DEFAULT 1,    -- 0 = ẩn khỏi trang chủ
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Các phiên bản phát hành & artifact trên R2
CREATE TABLE releases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  version TEXT NOT NULL,                    -- vd: 2.1.4
  channel TEXT NOT NULL DEFAULT 'stable',   -- stable | beta | nightly
  status TEXT NOT NULL DEFAULT 'live',      -- live | draft | plan
  is_latest INTEGER NOT NULL DEFAULT 0,     -- Đánh dấu bản mới nhất của project
  r2_key TEXT NOT NULL,                     -- vd: iclipvault/IClipVault-2.1.4.ipa
  file_name TEXT NOT NULL,                  -- vd: IClipVault-2.1.4.ipa
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT DEFAULT '',
  changelog_md TEXT DEFAULT '',
  download_count INTEGER NOT NULL DEFAULT 0,
  released_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX idx_projects_order ON projects(sort_order, id);
CREATE INDEX idx_releases_project ON releases(project_id, is_latest, released_at);
```

---

## 5. Luồng chức năng đầy đủ

### 5.1. Luồng người xem (Public `/`)
1. Vào `/` → Worker gọi D1 trả danh sách dự án `is_visible = 1` (theo `sort_order`) + release `status = 'live' / 'plan'` + `site_settings`.
2. Người dùng lọc theo nền tảng (`iOS`, `Windows`, `Web/CLI`…) hoặc mở `/projects/:slug` để đọc chi tiết Markdown & xem screenshot từ R2.
3. Bấm **Tải từ R2** → gọi `GET /api/download/:releaseId`:
   - Worker tăng `download_count = download_count + 1` trong D1 (bất đồng bộ via `ctx.waitUntil`).
   - Trả file từ R2 với `Content-Disposition: attachment; filename="..."` và header cache hợp lý (hoặc redirect sang custom domain R2).
4. Bấm `SHA-256` → copy checksum vào clipboard + hiện toast xác nhận.

### 5.2. Luồng Đăng nhập & Quản trị (`/admin/login` → `/admin`)

#### 0. Đăng nhập & Phiên làm việc (`/admin/login`)
- Truy cập `/admin` khi chưa có session hợp lệ → tự chuyển hướng sang **`/admin/login`**.
- **Giao diện form login chuẩn Apple:**
  - Nền thoáng Light/Dark, 1 thẻ bo góc `24px` (`max-width: 380px`) căn giữa màn hình.
  - Logo + tiêu đề ngắn (*"Đăng nhập quản trị"*), 2 ô input bo góc mềm (**Tên đăng nhập** & **Mật khẩu** có nút hiện/ẩn), nút pill xanh dương **Đăng nhập**, dòng lỗi tinh tế màu đỏ khi sai thông tin, và link quay lại Trang chủ.
- **Luồng xác thực backend (Workers):**
  1. Client gửi `POST /api/auth/login` (`{ username, password }`).
  2. Worker kiểm tra `username` và `password` đối chiếu với `env.ADMIN_USERNAME` và `env.ADMIN_PASSWORD_HASH` (hoặc `env.ADMIN_PASSWORD`) bằng **so sánh constant-time**; có thể kèm giới hạn số lần thử sai / Turnstile.
  3. Hợp lệ → ký payload `{ sub, iat, exp }` bằng `env.SESSION_SECRET` (Web Crypto HMAC-SHA256), set cookie **`phohoccode_session`** (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`).
  4. Mọi route `/api/admin/*` chạy middleware verify cookie; nếu hết hạn hoặc không hợp lệ → trả `401 Unauthorized` và frontend đẩy về `/admin/login`.
  5. Nút **Đăng xuất** ở header `/admin` gọi `POST /api/auth/logout` để xóa cookie (`Max-Age=0`).
- **Cấu hình env mẫu (local `.dev.vars`, thêm vào `.gitignore`):**
  ```env
  ADMIN_USERNAME=admin
  ADMIN_PASSWORD=your-strong-password-here
  # Hoặc ưu tiên hash thay vì plaintext:
  # ADMIN_PASSWORD_HASH=pbkdf2_sha256$100000$<salt>$<hash>
  SESSION_SECRET=replace-with-random-64-hex-string
  CI_TOKEN=replace-with-random-ci-token
  ```
  *(Khi deploy production trên Cloudflare Workers, nạp các biến này bằng **Workers Secrets** qua CLI `cf`, tuyệt đối không đặt trong `vars` thường hoặc commit lên GitHub.)*

#### A. Quản lý Dự án tùy ý (`/admin/projects`)
- **Thêm dự án mới (`+ Thêm dự án`):**
  - Nhập: Tên, `slug` (tự sinh từ tên, sửa được), Tagline, Mô tả chi tiết (Markdown có xem trước), Nền tảng (`iOS`/`macOS`/`Windows`/`Web`/`CLI`/`Library`), Tags, Link GitHub, Giấy phép.
  - Chọn **Bố cục trên Trang chủ:** `wide` (12 cột nổi bật) / `half` (6 cột) / `compact` (4 cột) + bật/tắt **Hiện ở Hero Stage** (tối đa 3).
  - **Upload Icon & Ảnh Mockup/Screenshot** thẳng lên R2 (prefix `media/{slug}/...`) có xem trước ngay.
  - Chọn **Trạng thái:** `Live` / `Beta` / `Plan` / `Draft` / `Archived`.
- **Chỉnh sửa dự án:** cập nhật bất kỳ trường nào, đổi ảnh cover/icon (xóa ảnh cũ trên R2 nếu thay mới để không tốn rác).
- **Sắp xếp thứ tự:** kéo thả (drag-and-drop) hoặc nút lên/xuống → cập nhật `sort_order` hàng loạt.
- **Ẩn / Hiện nhanh:** bật/tắt `is_visible` mà không cần xóa dữ liệu.
- **Xóa dự án:** hiện hộp thoại xác nhận **gồm tùy chọn** *"Xóa luôn toàn bộ file release & ảnh liên quan trên Cloudflare R2"* để tránh sót file mồ côi.

#### B. Quản lý Releases & R2 (`/admin/releases`)
- **Upload bản phát hành mới:**
  - Chọn dự án, nhập phiên bản (`semver`), kênh (`stable`/`beta`), changelog, bật/tắt `Đặt làm bản Latest`.
  - Chọn hoặc kéo thả file (`.ipa`, `.zip`, `.dmg`, `.exe`, `.apk`...).
  - **Tự động tính `SHA-256` ngay trên trình duyệt** bằng `crypto.subtle.digest('SHA-256', arrayBuffer)` trước khi gửi (không tốn CPU Worker!).
  - **Upload lên R2:**
    - File nhỏ (< 90 MB): đẩy thẳng qua `POST /api/admin/releases/upload` → Worker ghi trực tiếp vào binding `env.RELEASES_BUCKET.put(...)`.
    - File lớn (≥ 90 MB): dùng R2 **multipart upload** hoặc **presigned URL** (S3-compatible API) để không vướng giới hạn request body của Worker.
- **Thao tác nhanh trên từng bản:** `Publish / Chuyển nháp`, `Đặt làm Latest`, `Sửa changelog`, `Copy link tải trực tiếp`, `Xóa` (gỡ cả record D1 lẫn object trên R2).
- **Duyệt file R2 (R2 Explorer mini):** Liệt kê dung lượng thực tế theo từng thư mục (`iclipvault/`, `media/`, ...), phát hiện **file mồ côi** không gắn với release/dự án nào để dọn sạch 1 chạm.

#### C. Cài đặt Trang chủ (`/admin/settings`)
- Chỉnh **Tên website**, **Badge Hero**, **Tiêu đề Hero**, **Phụ đề Hero**, **Link GitHub**, **Chữ Footer**, **Domain tải R2**.
- Bấm **Lưu** → Trang chủ đổi ngay lập tức, không cần deploy lại.

#### D. Tích hợp GitHub Actions tự động (Tùy chọn nâng cao)
- Khi repo `IClipVault` / `ISwipeClean` / `IDocShield` build xong `.ipa` trên `macos-26`:
  - Workflow gửi file lên `POST /api/ci/releases` kèm `Authorization: Bearer <CI_TOKEN>`.
  - Worker kiểm tra token, lưu file vào R2, lưu metadata + SHA-256 vào D1, tự chuyển cờ `is_latest`.

---

## 6. Danh sách API Endpoints (Cloudflare Workers)

### Public API
- `GET /api/site` — Trả `site_settings` + `projects` hiển thị + số liệu tổng hợp (cache ngắn).
- `GET /api/projects/:slug` — Chi tiết dự án + toàn bộ release công khai.
- `GET /api/releases?platform=&status=` — Danh sách bản phát hành đã lọc.
- `GET /api/download/:releaseId` — Tăng lượt tải trong D1 và trả file từ R2.
- `GET /api/media/*` — Phục vụ icon/cover/screenshot từ R2 (kèm header `Cache-Control` dài hạn).

### Auth API
- `POST /api/auth/login` — Kiểm tra `ADMIN_USERNAME` / `ADMIN_PASSWORD` (hoặc `ADMIN_PASSWORD_HASH`) từ env/Secrets và cấp cookie session HMAC-SHA256.
- `POST /api/auth/logout` — Xóa session cookie.
- `GET /api/auth/me` — Kiểm tra trạng thái đăng nhập hiện tại (frontend dùng để guard route `/admin`).

### Admin API *(bắt buộc có session cookie hợp lệ)*
- `GET /api/admin/overview` — Thống kê dung lượng R2, tổng lượt tải, số dự án/release.
- `GET|POST /api/admin/projects` — Danh sách & tạo dự án mới.
- `PATCH|DELETE /api/admin/projects/:id` — Sửa / xóa dự án (tùy chọn dọn file R2).
- `POST /api/admin/projects/reorder` — Cập nhật `sort_order` hàng loạt.
- `POST /api/admin/media` — Upload icon/cover/screenshot lên R2.
- `GET /api/admin/releases` — Danh sách tất cả release (kể cả nháp).
- `POST /api/admin/releases/upload` — Upload file release lên R2 + tạo dòng D1.
- `PATCH|DELETE /api/admin/releases/:id` — Sửa changelog, bật/tắt `live`/`draft`, đổi `is_latest`, xóa kèm object R2.
- `GET /api/admin/r2/orphans` & `DELETE /api/admin/r2/object` — Quét & dọn file mồ côi.
- `GET|PUT /api/admin/settings` — Đọc & cập nhật `site_settings`.

### CI/CD API *(bảo vệ bởi `CI_TOKEN` secret)*
- `POST /api/ci/releases` — Nhận bản build tự động từ GitHub Actions.

---

## 7. Kế hoạch triển khai theo từng giai đoạn

### Giai đoạn 1 — Khởi tạo project Cloudflare & D1/R2
- Chốt tên website & domain.
- Tạo project **Workers + Static Assets** (React + Vite + Tailwind CSS, dùng CLI `cf`).
- Khởi tạo bucket **Cloudflare R2** (`phohoccode-releases`) và database **D1** (`phohoccode-hub-db`).
- Chạy migration SQL schema mục 4 và seed dữ liệu mẫu (`IClipVault`, `ISwipeClean`, `IDocShield`).

### Giai đoạn 2 — Giao diện Trang chủ chuẩn Apple (`/`) & Chi tiết dự án (`/projects/:slug`)
- Áp dụng đúng token Light/Dark, Sticky Glass Navbar, Hero Stage 3 thiết bị, Metric Strip, Bento Grid động, Architecture Strip, Releases list có lọc + copy `SHA-256` + Footer.
- Responsive hoàn chỉnh cho cả Desktop & Mobile.

### Giai đoạn 3 — Backend Workers API + Upload R2 & Tải xuống
- Implement toàn bộ Public API + Admin API + streaming R2 + tăng đếm lượt tải qua `ctx.waitUntil`.
- Bổ sung kiểm tra dữ liệu đầu vào (`zod`), chống path traversal trên object key R2, kiểm tra MIME/kích thước file khi upload.

### Giai đoạn 4 — Bảng quản trị `/admin` đầy đủ
- **Projects Manager:** Thêm/sửa/ẩn/xóa/sắp xếp dự án tùy ý + upload icon & cover lên R2 + chọn layout `wide`/`half`/`compact` & `featured_in_hero`.
- **Releases Manager:** Upload kéo-thả có tính `SHA-256` trên browser, Publish/Draft, đặt `Latest`, xóa kèm R2.
- **R2 Explorer mini:** Xem dung lượng thực tế & dọn file mồ côi.
- **Settings:** Sửa nội dung Hero / tên web / link GitHub / Footer trực tiếp.

### Giai đoạn 5 — Xác thực env/Secrets, Deploy & Nối GitHub Actions
- Cấu hình `.dev.vars` (local, đã ignore trong Git) và nạp `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (hoặc `ADMIN_PASSWORD`), `SESSION_SECRET`, `CI_TOKEN` bằng **Workers Secrets** trên Cloudflare.
- Kiểm thử đủ luồng: sai mật khẩu báo lỗi rõ, chưa login vào `/admin` bị chuyển về `/admin/login`, gọi trực tiếp `/api/admin/*` không có cookie trả `401`, đăng xuất xóa cookie sạch sẽ.
- *(Tùy chọn)* Thêm rate limiting / **Cloudflare Turnstile** vào form `/admin/login` chống dò mật khẩu.
- Deploy chính thức bằng `cf deploy`, gắn domain riêng (nếu có) và kiểm thử thực tế trên cả PC + iPhone.
- *(Tùy chọn)* Thêm bước tự động đẩy `.ipa` lên `POST /api/ci/releases` vào workflow build của `IClipVault` / `ISwipeClean` / `IDocShield`.

---

## 8. Prompt gợi ý để bắt đầu triển khai ở session mới

```text
Hãy đọc file d:\Project\Tester\OPENSOURCE_HUB_SPEC.md và xem giao diện tham chiếu tại OpenSource_Hub_Apple_Mockup.html để nắm toàn bộ kiến trúc Cloudflare (Workers + Static Assets + R2 + D1), thiết kế UI chuẩn Apple (Light/Dark), form đăng nhập /admin/login đọc tài khoản/mật khẩu từ env (Workers Secrets / .dev.vars, session cookie HttpOnly HMAC-SHA256) và luồng /admin quản lý thêm/sửa/xóa/sắp xếp dự án tùy ý.
Sau khi đọc xong, hãy xác nhận nhanh với tôi tên website, thư mục đặt source code và tài khoản Cloudflare hiện có, rồi bắt đầu triển khai theo từng giai đoạn trong tài liệu.
```
