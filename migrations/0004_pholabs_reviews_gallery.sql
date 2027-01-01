-- Migration 0004: Rename brand to PhoLabs, add multi-screenshot gallery, Google users, and Play Store reviews

UPDATE site_settings
SET value = 'PhoLabs', updated_at = datetime('now')
WHERE key = 'site_name';

UPDATE site_settings
SET value = '© 2027 PhoLabs. Phần mềm miễn phí & mã nguồn mở theo giấy phép MIT.', updated_at = datetime('now')
WHERE key = 'footer_text';

UPDATE site_settings
SET value = 'Kho ứng dụng miễn phí, mã nguồn mở của PhoLabs — gọn nhẹ, không quảng cáo và tôn trọng quyền riêng tư tuyệt đối.', updated_at = datetime('now')
WHERE key = 'hero_subtitle';

-- Multi-screenshot gallery (JSON array of media keys)
ALTER TABLE projects ADD COLUMN screenshots_json TEXT NOT NULL DEFAULT '[]';

-- Public users authenticated via Google OAuth 2.0
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Play Store style user ratings & reviews (1 review per user per app, editable)
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  device_type TEXT NOT NULL DEFAULT 'phone',
  comment TEXT NOT NULL DEFAULT '',
  helpful_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(project_id, user_id),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Helpful votes ("Nội dung này có hữu ích cho bạn không? Có / Không")
CREATE TABLE IF NOT EXISTS review_votes (
  review_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  is_helpful INTEGER NOT NULL CHECK (is_helpful IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (review_id, user_id),
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reviews_project_created ON reviews(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_project_device ON reviews(project_id, device_type);
CREATE INDEX IF NOT EXISTS idx_review_votes_review ON review_votes(review_id);
