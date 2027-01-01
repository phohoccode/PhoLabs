-- Migration 0003: Replace technical/infrastructure seed copy with clean user-facing open-source app copy

UPDATE site_settings
SET value = '100% Miễn phí • Mã nguồn mở • Không quảng cáo', updated_at = datetime('now')
WHERE key = 'hero_badge' AND value LIKE '%Cloudflare%';

UPDATE site_settings
SET value = 'Bộ sưu tập ứng dụng miễn phí, mã nguồn mở, tập trung vào tốc độ và quyền riêng tư tuyệt đối trên thiết bị của bạn.', updated_at = datetime('now')
WHERE key = 'hero_subtitle' AND value LIKE '%Cloudflare%';

UPDATE site_settings
SET value = '© 2027 ipa.phodev.xyz. Phần mềm miễn phí & mã nguồn mở theo giấy phép MIT.', updated_at = datetime('now')
WHERE key = 'footer_text' AND value = '© 2027 ipa.phodev.xyz. Mã nguồn mở theo giấy phép MIT.';

UPDATE projects
SET description_md = REPLACE(description_md, 'Tải tệp `.ipa` từ Cloudflare R2 bên dưới', 'Tải tệp `.ipa` miễn phí bên dưới'),
    updated_at = datetime('now')
WHERE slug = 'iclipvault' AND description_md LIKE '%Cloudflare R2%';
