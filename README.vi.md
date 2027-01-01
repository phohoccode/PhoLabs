<div align="center">
  <img src="public/icons/icon-192.png" alt="Logo PhoLabs" width="88" height="88" />
  <h1>PhoLabs</h1>
  <p><strong>Kho trưng bày và phân phối ứng dụng gọn nhẹ, tự chủ hạ tầng trên Cloudflare Workers.</strong></p>
  <p>
    <a href="README.md">English</a> ·
    <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
  </p>
  <p>
    <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-5.18-BC52EE?style=flat-square&logo=astro&logoColor=white" alt="Astro 5.18" /></a>
    <a href="https://workers.cloudflare.com"><img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1%20%2B%20R2-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers, D1 và R2" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" /></a>
    <a href="https://github.com/phohoccode/PhoLabs/stargazers"><img src="https://img.shields.io/github/stars/phohoccode/PhoLabs?style=flat-square" alt="GitHub Stars" /></a>
  </p>
  <p>
    <a href="#tính-năng-chính">Tính năng</a> ·
    <a href="#khởi-chạy-nhanh">Khởi chạy nhanh</a> ·
    <a href="#kiến-trúc-tổng-quan">Kiến trúc</a> ·
    <a href="docs/API_REFERENCE.md">Tài liệu API</a> ·
    <a href="docs/DEPLOYMENT.md">Triển khai</a>
  </p>
</div>

---

## Tổng quan

**PhoLabs** là ứng dụng web full-stack dùng để giới thiệu, phân phối và quản lý các bản phát hành phần mềm miễn phí cho nhiều nền tảng (`iOS`, `macOS`, `Windows`, `Android`, `Web`, `CLI`, `Thư viện`).

Dự án kết hợp trang kho ứng dụng SSR tại Edge (lấy cảm hứng từ bố cục kho ứng dụng hiện đại) với bảng điều khiển quản trị tích hợp sẵn, lưu trữ tệp cài đặt trên Cloudflare R2, hỗ trợ liên kết tải ngoài (kèm đồng bộ nhanh từ GitHub Releases), hệ thống đánh giá đăng nhập bằng Google OAuth, ứng dụng PWA và nguồn dữ liệu JSON tự động cho AltStore / SideStore.

## Điểm nổi bật

- **SSR tại Edge tối ưu SEO:** Astro 5 render trực tiếp từ Cloudflare D1, tích hợp sẵn thẻ meta, Open Graph, JSON-LD (`WebSite`, `ItemList`, `SoftwareApplication`), `/sitemap.xml` động và `/robots.txt`.
- **Phân phối bản phát hành linh hoạt (Hybrid):** Tải tệp cài đặt trực tiếp lên Cloudflare R2 (hỗ trợ tải phân mảnh multipart cho tệp >= 90 MB) hoặc gắn liên kết ngoài như GitHub Releases mà vẫn thống kê chính xác lượt tải qua `/api/download/:releaseId`.
- **Không cần quản trị máy chủ CSDL riêng:** Toàn bộ ứng dụng vận hành trên Cloudflare Workers, Cloudflare D1 và Cloudflare R2.
- **Quản trị toàn diện tại `/admin`:** Thêm/sửa/ẩn/sắp xếp ứng dụng, chọn màu chuyển sắc trực quan, kéo thả ảnh, xem trước trực tiếp (Desktop/Mobile), quản lý người dùng, kiểm duyệt đánh giá và dọn tệp R2 không còn sử dụng mà không cần deploy lại.

## Tính năng chính

### Kho ứng dụng công khai (`/`, `/projects/:slug`)
- **Giao diện phẳng hiện đại (Flat UI):** Thanh bên cố định trên máy tính và thanh tab nổi trên điện thoại, hỗ trợ chế độ Sáng/Tối và hiệu ứng chuyển trang Astro View Transitions.
- **Khám phá & tìm kiếm:** Tìm kiếm tức thì, lọc theo nền tảng (`iOS`, `macOS`, `Windows`, `Web / CLI`), mục *Cập nhật mới* (`/?tab=updates`), cùng các hàng *Tải nhiều nhất* và *Đánh giá cao nhất*.
- **Trang chi tiết ứng dụng:** Ảnh nền tối đầu trang, thanh trượt nhiều ảnh giao diện kèm hộp xem ảnh phóng to toàn màn hình (Portal Lightbox), mô tả Markdown an toàn, lịch sử phiên bản và ứng dụng liên quan.
- **Xếp hạng & Đánh giá cộng đồng:** Đăng nhập bằng tài khoản Google OAuth 2.0, biểu đồ phân bổ 5 mức sao, lọc theo thiết bị, sửa/xóa bài đánh giá của chính mình và bình chọn hữu ích.
- **Nguồn AltStore / SideStore:** Tự động sinh `/source.json` cho các bản phát hành iOS đang hoạt động.
- **Hỗ trợ PWA cài đặt độc lập:** Hai manifest tách biệt cho người dùng (`/manifest.webmanifest`) và quản trị (`/manifest-admin.webmanifest`), kèm Service Worker (`public/sw.js`) và trang ngoại tuyến (`public/offline.html`).

### Bảng quản trị (`/admin/*`)
- **Tổng quan & Thống kê:** Tổng lượt tải, số ứng dụng/phiên bản, bảng lượt tải và điểm sao theo từng ứng dụng, đánh giá mới nhất và thanh dung lượng lưu trữ R2.
- **Trình chỉnh sửa dự án chia đôi toàn màn hình:** Chỉnh sửa thông tin bên trái và xem trước trực tiếp giao diện Trang chi tiết / Thẻ Trang chủ (máy tính & điện thoại) bên phải; hỗ trợ kéo thả biểu tượng, ảnh bìa 16:9 và tối đa 12 ảnh giao diện.
- **Quản lý bản phát hành Hybrid:** Tải tệp trực tiếp (< 95 MB hoặc multipart >= 90 MB), dán liên kết tải ngoài, hoặc bấm 1 lần để đồng bộ phiên bản, ghi chú và danh sách tệp từ GitHub Release mới nhất của kho công khai.
- **Quản lý cộng đồng & tệp lưu trữ:** Tra cứu/xóa tài khoản Google, lọc & gỡ đánh giá vi phạm, quét và dọn dẹp tệp R2 không còn tham chiếu.
- **API cho CI/CD:** Đẩy bản build tự động từ GitHub Actions qua `POST /api/ci/releases` bảo vệ bằng Bearer token.

## Kiến trúc tổng quan

```mermaid
flowchart LR
  User["Trình duyệt / PWA / AltStore"] --> Edge["Cloudflare Worker<br/>(Astro 5 SSR + Hono API)"]
  Admin["Bảng quản trị (/admin)"] --> Edge
  CI["CI/CD Pipeline"] --> Edge

  Edge --> D1[("Cloudflare D1<br/>projects, releases, users,<br/>reviews, site_settings")]
  Edge --> R2[("Cloudflare R2<br/>biểu tượng, ảnh bìa, ảnh chụp,<br/>tệp cài đặt")]
  Edge -. "OAuth 2.0" .-> Google["Google Identity"]
  Edge -. "Đồng bộ bản phát hành" .-> GitHub["GitHub Releases API"]
```

Xem chi tiết luồng xử lý, lược đồ cơ sở dữ liệu và cơ chế xác thực tại [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| Giao diện & SSR | Astro `5.18`, `@astrojs/cloudflare`, React `19`, React Router `7` |
| Thiết kế & Component | Tailwind CSS `4`, `@ui-sdk/react`, Lucide React |
| Backend API & Kiểm định | Hono `4`, Zod `4`, Marked `15` |
| Hạ tầng & Lưu trữ | Cloudflare Workers (`nodejs_compat`), Cloudflare D1, Cloudflare R2 |
| Ngôn ngữ & Công cụ | TypeScript `5.8`, Wrangler `4.172` |

## Yêu cầu hệ thống

- **Node.js** 20+ (đã kiểm chứng trên Node.js `v22.13.1`) và **npm**
- Tài khoản **Cloudflare** bật Workers, D1 và R2 (chỉ cần khi triển khai production; phát triển cục bộ chạy trực tiếp qua giả lập local của Wrangler)
- *(Tùy chọn)* Bộ khóa **Google Cloud OAuth 2.0** (Client ID & Client Secret) nếu muốn bật tính năng đăng nhập Google để đánh giá ứng dụng

## Khởi chạy nhanh

1. **Clone mã nguồn và cài đặt gói phụ thuộc:**

   ```bash
   git clone https://github.com/phohoccode/PhoLabs.git
   cd PhoLabs
   npm install
   ```

2. **Tạo tệp biến môi trường cục bộ (`.dev.vars`):**

   Khởi tạo nhanh `.dev.vars` với mật khẩu quản trị mã hóa PBKDF2-SHA256 và khóa bí mật ngẫu nhiên:

   ```bash
   node scripts/init-dev-vars.mjs admin "mat-khau-manh-cua-ban"
   ```

   Hoặc sao chép `.dev.vars.example` thành `.dev.vars` và tự tạo chuỗi băm mật khẩu:

   ```bash
   cp .dev.vars.example .dev.vars
   node scripts/hash-password.mjs "mat-khau-manh-cua-ban"
   ```

   > Để dùng đăng nhập Google ở môi trường cục bộ, bổ sung thêm `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` vào `.dev.vars` (không bao giờ commit `.dev.vars` lên Git).

3. **Chạy migration khởi tạo CSDL D1 cục bộ:**

   ```bash
   npm run db:migrate:local
   ```

4. **Khởi động máy chủ phát triển:**

   ```bash
   npm run dev
   ```

   - Kho ứng dụng: `http://localhost:4321/`
   - Bảng quản trị: `http://localhost:4321/admin`
   - Nguồn AltStore: `http://localhost:4321/source.json`

## Các lệnh thường dùng

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Chạy máy chủ phát triển Astro kèm Cloudflare platform proxy |
| `npm run build` | Build gói SSR Worker và tài nguyên tĩnh vào `dist/` |
| `npm run preview` | Build và xem trước cục bộ bằng `wrangler dev` |
| `npm run deploy` | Build và triển khai lên Cloudflare Workers bằng `wrangler deploy` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript trên cả `tsconfig.json` và `tsconfig.worker.json` |
| `npm run db:migrate:local` | Áp dụng các file SQL migration vào D1 cục bộ |
| `npm run db:migrate:remote` | Áp dụng các file SQL migration vào D1 production trên Cloudflare |
| `npm run cf-typegen` | Tạo lại `worker-configuration.d.ts` từ `wrangler.jsonc` |

## Biến môi trường & Khóa bí mật

| Biến | Bắt buộc | Mục đích |
|---|---|---|
| `ADMIN_USERNAME` | Có | Tên đăng nhập quản trị viên |
| `ADMIN_PASSWORD_HASH` | Khuyến nghị | Chuỗi băm PBKDF2-SHA256 (`pbkdf2_sha256$100000$<salt>$<hash>`) tạo từ `scripts/hash-password.mjs` |
| `ADMIN_PASSWORD` | Dự phòng | Mật khẩu dự phòng nếu chưa đặt `ADMIN_PASSWORD_HASH` (so sánh constant-time SHA-256) |
| `SESSION_SECRET` | Có | Khóa ngẫu nhiên (khuyến nghị 64+ ký tự hex) dùng ký HMAC-SHA256 cho cookie phiên |
| `CI_TOKEN` | Tùy chọn | Bearer token xác thực cho `POST /api/ci/releases` |
| `GOOGLE_CLIENT_ID` | Tùy chọn | Client ID cho đăng nhập Google OAuth 2.0 |
| `GOOGLE_CLIENT_SECRET` | Tùy chọn | Client Secret cho đăng nhập Google OAuth 2.0 |

Xem hướng dẫn cấu hình Cloudflare, Redirect URI cho Google OAuth và tích hợp CI/CD chi tiết tại [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Hệ thống tài liệu

- [Tài liệu Kiến trúc](docs/ARCHITECTURE.md) — Kiến trúc hệ thống, lược đồ D1, cơ chế xác thực và luồng tải lên/tải xuống
- [Tài liệu API](docs/API_REFERENCE.md) — Danh mục đầy đủ các API công khai, đánh giá, quản trị, CI/CD và nguồn feed
- [Hướng dẫn Triển khai & Tự lưu trữ](docs/DEPLOYMENT.md) — Cài đặt cục bộ, khởi tạo D1/R2, nạp Secrets và deploy Cloudflare
- [Lịch sử thay đổi](CHANGELOG.md) — Tổng hợp các thay đổi đáng chú ý
- [Hướng dẫn đóng góp](CONTRIBUTING.md) — Quy trình phát triển và gửi Pull Request
- [Chính sách Bảo mật](SECURITY.md) — Cơ chế bảo mật và quy trình báo cáo lỗ hổng
- [Thông báo mã nguồn bên thứ ba](THIRD_PARTY_NOTICES.md) — Danh sách thư viện phụ thuộc và giấy phép SPDX đã xác minh

## Hạn chế hiện tại

- **Chưa có bộ test tự động (unit/E2E):** Hiện tại việc kiểm thử dựa trên `npm run typecheck`, kiểm tra build và smoke test thủ công/API.
- **Ngôn ngữ giao diện:** Toàn bộ giao diện web công khai và quản trị hiện đang viết bằng tiếng Việt, chưa hỗ trợ chuyển đổi đa ngôn ngữ (i18n).
- **Giới hạn upload 1 lần:** Tải trực tiếp một yêu cầu tối đa 95 MB (`MAX_DIRECT_RELEASE_BYTES`); tệp lớn hơn dùng cơ chế multipart trong `/admin/releases` (chưa hỗ trợ trên `/api/ci/releases`).
- **Giới hạn GitHub API:** Tính năng đồng bộ GitHub Release mới nhất gọi API công khai không kèm token nên chịu giới hạn tốc độ theo IP và chỉ đọc được kho công khai.

## Đóng góp & Bảo mật

- Xem [CONTRIBUTING.md](CONTRIBUTING.md) và [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) trước khi mở Issue hoặc Pull Request.
- Xem [SECURITY.md](SECURITY.md) khi báo cáo lỗ hổng bảo mật hoặc triển khai thực tế.

## Giấy phép

> **Lưu ý:** Repository hiện chưa có tệp `LICENSE` gốc và chưa khai báo trường `license` trong `package.json`. Cho đến khi chủ dự án bổ sung tệp giấy phép chính thức, mã nguồn repository chịu quy định bản quyền mặc định. (Từng ứng dụng được trưng bày bên trong PhoLabs có thể mang thông tin giấy phép riêng trong cơ sở dữ liệu.)
