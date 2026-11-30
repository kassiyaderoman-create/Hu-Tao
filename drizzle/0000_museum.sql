CREATE TABLE museum_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  salt TEXT NOT NULL,
  code_hash TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE museum_requests (
  user_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending', 'approved', 'denied', 'revoked')),
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
--> statement-breakpoint
CREATE INDEX museum_requests_state ON museum_requests (state, created_at DESC);
--> statement-breakpoint
CREATE TABLE museum_attempts (
  user_id TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
