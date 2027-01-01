CREATE TABLE activity_seen (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  last_seen_seq INTEGER NOT NULL CHECK (last_seen_seq >= 0)
) STRICT;
