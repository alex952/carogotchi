CREATE TABLE activity (
  seq INTEGER NOT NULL UNIQUE,
  id TEXT NOT NULL PRIMARY KEY,
  type TEXT NOT NULL,
  actor_member_id TEXT REFERENCES members (id),
  actor_family_id TEXT REFERENCES families (id),
  carogotchi_id TEXT REFERENCES carogotchis (id),
  other_carogotchi_id TEXT REFERENCES carogotchis (id),
  owner_member_id TEXT REFERENCES members (id),
  owner_family_id TEXT REFERENCES families (id),
  origin TEXT CHECK (origin IN ('normal', 'friendship')),
  clan_day TEXT NOT NULL,
  occurred_at INTEGER NOT NULL,
  recorded_at INTEGER NOT NULL,
  payload TEXT NOT NULL
) STRICT;
CREATE INDEX activity_day_type ON activity (clan_day, type);
CREATE INDEX activity_occurred ON activity (occurred_at, id);
CREATE INDEX activity_owner_seq ON activity (owner_member_id, seq);
CREATE INDEX activity_carogotchi ON activity (carogotchi_id, occurred_at);

CREATE TABLE grants (
  id TEXT NOT NULL PRIMARY KEY,
  grant_key TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL REFERENCES members (id),
  kind TEXT NOT NULL CHECK (kind IN ('egg', 'item')),
  content_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered')),
  carogotchi_id TEXT REFERENCES carogotchis (id),
  clan_day TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  delivered_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'delivered') = (delivered_at IS NOT NULL))
) STRICT;
CREATE INDEX grants_member ON grants (member_id, status, created_at);

CREATE TABLE command_receipts (
  member_id TEXT NOT NULL REFERENCES members (id),
  command_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status INTEGER NOT NULL,
  response TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (member_id, command_id)
) STRICT;
CREATE INDEX command_receipts_created ON command_receipts (created_at);

CREATE TABLE daily_usage (
  member_id TEXT NOT NULL REFERENCES members (id),
  usage_type TEXT NOT NULL,
  clan_day TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (member_id, usage_type, clan_day)
) STRICT;
