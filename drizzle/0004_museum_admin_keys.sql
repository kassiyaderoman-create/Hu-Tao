CREATE TABLE museum_admin_keys (
  id TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE
);
