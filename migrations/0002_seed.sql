-- Migration 0002: Seed default site settings and initial projects/releases

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('site_name', 'ipa.phodev.xyz'),
  ('hero_badge', 'Open Source • Powered by Cloudflare Workers & R2'),
  ('hero_title', 'Phần mềm tinh gọn.
Cho thiết bị của bạn.'),
  ('hero_subtitle', 'Bộ sưu tập ứng dụng mã nguồn mở tập trung vào tốc độ, quyền riêng tư tuyệt đối và trải nghiệm chuẩn Apple — lưu trữ và phân phối trực tiếp từ Cloudflare R2.'),
  ('github_url', 'https://github.com/phohoccode'),
  ('footer_text', '© 2027 ipa.phodev.xyz. Mã nguồn mở theo giấy phép MIT.'),
  ('r2_public_domain', '');

INSERT OR IGNORE INTO projects (
  slug, name, tagline, description_md, platform, tags_json, status, layout,
  featured_in_hero, repo_url, license, accent_gradient, sort_order, is_visible
) VALUES
(
  'iclipvault',
  'IClipVault',
  'Quản lý lịch sử clipboard nhiều mục ngay trên iPhone. Ghim mẫu quan trọng, tìm kiếm tức thì, chèn thẳng từ Keyboard Extension và lưu qua Back Tap Shortcut.',
  '## Tổng quan

**IClipVault** lưu lịch sử clipboard hoàn toàn cục bộ trên iPhone của bạn — không máy chủ ngoài, không theo dõi, không quảng cáo.

### Tính năng chính
- Lưu nhiều mục văn bản, liên kết, số tài khoản và ghi chú nhanh
- Ghim các mục thường dùng để truy cập 1 chạm
- **Keyboard Extension** dán nhanh ngay trong mọi ứng dụng
- Hỗ trợ **App Intents** và **Back Tap Shortcut**

### Cài đặt
Tải tệp `.ipa` từ Cloudflare R2 bên dưới và cài qua AltStore, SideStore hoặc Sideloadly.',
  'ios',
  '["iOS 26","SwiftUI","Keyboard","Offline"]',
  'live',
  'wide',
  1,
  'https://github.com/phohoccode/IClipVault',
  'MIT',
  'linear-gradient(145deg, #0071E3, #2997FF)',
  10,
  1
),
(
  'iswipeclean',
  'ISwipeClean',
  'Dọn ảnh & video nặng kiểu quẹt Tinder mượt 120Hz. Gom Giỏ chờ xóa an toàn 30 ngày, lọc Screenshots cũ và Video 4K.',
  '## Tổng quan

**ISwipeClean** giúp giải phóng dung lượng thư viện Ảnh trên iPhone chỉ bằng thao tác quẹt trái/phải mượt mà.

### Điểm nổi bật
- Giao diện **Liquid Glass** tối ưu 120Hz ProMotion
- Quẹt trái đưa vào **Giỏ chờ xóa**, xác nhận xóa 1 đợt duy nhất
- Bộ lọc nhanh cho Video 4K dung lượng lớn và Screenshots cũ
- 100% xử lý trực tiếp trên thiết bị với **PhotoKit**',
  'ios',
  '["Liquid Glass","PhotoKit","120Hz","Offline"]',
  'plan',
  'half',
  1,
  'https://github.com/phohoccode/ISwipeClean',
  'MIT',
  'linear-gradient(145deg, #312E81, #BE185D 60%, #EA580C)',
  20,
  1
),
(
  'idocshield',
  'IDocShield',
  'Đóng dấu Watermark CCCD chéo toàn ảnh, gỡ GPS/EXIF ẩn, rút chữ OCR tiếng Việt offline và ghép 2 mặt vào 1 trang PDF A4.',
  '## Tổng quan

**IDocShield** bảo vệ ảnh giấy tờ tùy thân trước khi gửi đi xác minh hoặc thuê trọ.

### Điểm nổi bật
- Đóng dấu **Watermark chéo toàn ảnh** tùy chỉnh nội dung, ngày giờ và độ mờ
- Tự động gỡ toàn bộ metadata **EXIF / GPS** ẩn trong ảnh
- Nhận diện văn bản **OCR tiếng Việt offline** bằng Apple Vision
- Ghép 2 mặt giấy tờ căn chuẩn lên **1 trang PDF A4**',
  'ios',
  '["Vision","PDFKit","ImageIO","Offline"]',
  'plan',
  'half',
  1,
  'https://github.com/phohoccode/IDocShield',
  'MIT',
  'linear-gradient(145deg, #0F172A, #334155)',
  30,
  1
);

INSERT OR IGNORE INTO releases (
  id, project_id, version, channel, status, is_latest, r2_key, file_name,
  file_size_bytes, sha256, changelog_md, download_count, released_at
) VALUES
(
  1,
  (SELECT id FROM projects WHERE slug = 'iclipvault'),
  '2.1.4',
  'stable',
  'live',
  1,
  'iclipvault/IClipVault-2.1.4.ipa',
  'IClipVault-2.1.4.ipa',
  5033164,
  'b25dab2e8292240729a1835e328c1db79f4e2a81c4560d8e1a2b3c4d5e6f7a8b',
  'Keyboard Extension, App Intents & Back Tap Shortcut ổn định trên iOS 26+.',
  148,
  '2026-12-31 10:00:00'
),
(
  2,
  (SELECT id FROM projects WHERE slug = 'iswipeclean'),
  '1.0.0-plan',
  'beta',
  'plan',
  1,
  '',
  'ISwipeClean-1.0.0.ipa',
  0,
  '',
  'Kế hoạch phát hành v1 — SwiftUI Liquid Glass & bộ lọc Video 4K.',
  0,
  '2027-01-01 00:00:00'
),
(
  3,
  (SELECT id FROM projects WHERE slug = 'idocshield'),
  '1.0.0-plan',
  'beta',
  'plan',
  1,
  '',
  'IDocShield-1.0.0.ipa',
  0,
  '',
  'Kế hoạch phát hành v1 — Watermark CCCD chéo, gỡ EXIF/GPS, OCR tiếng Việt & PDF A4.',
  0,
  '2027-01-01 00:00:00'
);
