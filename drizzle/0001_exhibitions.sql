CREATE TABLE exhibition_halls (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  frame TEXT NOT NULL DEFAULT 'gold' CHECK (frame IN ('gold', 'ink', 'ivory')),
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE exhibition_images (
  id TEXT PRIMARY KEY,
  hall_id TEXT NOT NULL REFERENCES exhibition_halls(id),
  caption TEXT NOT NULL,
  position INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX exhibition_images_hall_position ON exhibition_images(hall_id, position, id);
