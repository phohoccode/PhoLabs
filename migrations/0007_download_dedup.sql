-- Migration 0007: Privacy-safe per-visitor daily deduplication for release download counts
CREATE TABLE IF NOT EXISTS download_events (
  release_id INTEGER NOT NULL,
  visitor_hash TEXT NOT NULL,
  bucket_day TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (release_id, visitor_hash, bucket_day),
  FOREIGN KEY (release_id) REFERENCES releases(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_download_events_created ON download_events(created_at);
