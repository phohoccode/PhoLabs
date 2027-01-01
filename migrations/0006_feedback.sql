-- Migration 0006: User bug reports & feature feedback routed directly to /admin/feedback
CREATE TABLE IF NOT EXISTS feedback_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  user_id INTEGER,
  category TEXT NOT NULL DEFAULT 'suggestion',
  sender_name TEXT NOT NULL DEFAULT '',
  sender_email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT NOT NULL DEFAULT '',
  client_key TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_project_created ON feedback_items(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_status_created ON feedback_items(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_rate ON feedback_items(client_key, created_at DESC);
