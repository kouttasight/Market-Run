-- Preserve existing Netlify record keys and JSON payloads during migration.
-- ETags are opaque random values, including across deletion and recreation.
CREATE TABLE IF NOT EXISTS records (
  key TEXT PRIMARY KEY COLLATE BINARY NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  etag TEXT NOT NULL,
  updated_at INTEGER NOT NULL
) WITHOUT ROWID;
