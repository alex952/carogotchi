CREATE TABLE streaks (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  current INTEGER NOT NULL CHECK (current >= 0),
  best INTEGER NOT NULL CHECK (best >= 0),
  last_day TEXT,
  version INTEGER NOT NULL
) STRICT;
