CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  plan        TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE sessions (
  id_hash       TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    INTEGER NOT NULL,
  last_seen_at  INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL
);
CREATE INDEX sessions_user_id ON sessions(user_id);
CREATE INDEX sessions_expires_at ON sessions(expires_at);

CREATE TABLE magic_link_tokens (
  token_hash   TEXT PRIMARY KEY,
  email        TEXT NOT NULL CHECK (email = lower(email)),
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,
  consumed_at  INTEGER
);
CREATE INDEX magic_link_tokens_email ON magic_link_tokens(email);
CREATE INDEX magic_link_tokens_expires_at ON magic_link_tokens(expires_at);

CREATE TABLE sleeper_links (
  user_id           TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sleeper_user_id   TEXT NOT NULL,
  sleeper_username  TEXT NOT NULL,
  sleeper_avatar    TEXT,
  linked_at         INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);
CREATE INDEX sleeper_links_sleeper_user_id ON sleeper_links(sleeper_user_id);

CREATE TABLE auth_rate_limits (
  bucket        TEXT PRIMARY KEY,
  window_start  INTEGER NOT NULL,
  count         INTEGER NOT NULL
);
