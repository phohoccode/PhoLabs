-- Migration 0008: Dynamic Platforms & App Categories (App Store / Play Store style) + Home customization flags

CREATE TABLE IF NOT EXISTS platforms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_label TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'smartphone',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'grid',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  show_on_home INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO platforms (slug, name, short_label, icon, sort_order, is_visible) VALUES
  ('ios', 'iPhone / iOS', 'iOS', 'smartphone', 1, 1),
  ('macos', 'macOS', 'macOS', 'laptop', 2, 1),
  ('windows', 'Windows', 'Windows', 'monitor', 3, 1),
  ('android', 'Android', 'Android', 'smartphone', 4, 1),
  ('web', 'Web', 'Web', 'globe', 5, 1),
  ('cli', 'CLI', 'CLI', 'terminal', 6, 1),
  ('lib', 'Thư viện', 'Thư viện', 'package', 7, 1);

INSERT OR IGNORE INTO categories (slug, name, description, icon, sort_order, is_visible, show_on_home) VALUES
  ('utilities', 'Tiện ích', 'Công cụ gọn nhẹ hỗ trợ tác vụ hằng ngày trên thiết bị.', 'wrench', 1, 1, 1),
  ('photo-video', 'Ảnh & Video', 'Quản lý, dọn dẹp và xử lý hình ảnh, video nhanh chóng.', 'image', 2, 1, 1),
  ('productivity', 'Năng suất', 'Tăng tốc công việc, ghi chú và quản lý clipboard thông minh.', 'zap', 3, 1, 1),
  ('security', 'Bảo mật & Quyền riêng tư', 'Bảo vệ tài liệu cá nhân, che thông tin nhạy cảm ngoại tuyến.', 'shield', 4, 1, 1),
  ('developer', 'Công cụ lập trình', 'Ứng dụng, CLI và thư viện mã nguồn mở cho nhà phát triển.', 'code', 5, 1, 1),
  ('system', 'Hệ thống & Tối ưu', 'Tinh chỉnh giao diện, tối ưu hiệu năng và dọn dẹp hệ thống.', 'cpu', 6, 1, 1);

ALTER TABLE projects ADD COLUMN category_slug TEXT NOT NULL DEFAULT 'utilities';

UPDATE projects SET category_slug = 'productivity' WHERE slug = 'iclipvault';
UPDATE projects SET category_slug = 'photo-video' WHERE slug = 'iswipeclean';
UPDATE projects SET category_slug = 'security' WHERE slug = 'idocshield';

CREATE INDEX IF NOT EXISTS idx_projects_category ON projects(category_slug);
CREATE INDEX IF NOT EXISTS idx_platforms_sort ON platforms(is_visible, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories(is_visible, sort_order, id);

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('home_show_categories', '1'),
  ('home_show_top_downloads', '1'),
  ('home_show_top_rated', '1'),
  ('sidebar_hide_empty_platforms', '0');
