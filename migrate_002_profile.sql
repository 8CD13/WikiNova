-- Run ONCE in the D1 console if you already ran the original schema.sql (adds usernames, avatars, favourites).
ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN username_lc TEXT;
ALTER TABLE users ADD COLUMN username_changed_at INTEGER;
ALTER TABLE users ADD COLUMN avatar TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lc ON users (username_lc);
CREATE TABLE IF NOT EXISTS favourites (
  user_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  brand TEXT NOT NULL DEFAULT '',
  nova INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, code)
);
