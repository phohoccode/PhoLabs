-- Hybrid release downloads: allow external download URLs (e.g. GitHub Releases, App Store, direct links)
ALTER TABLE releases ADD COLUMN external_url TEXT NOT NULL DEFAULT '';
