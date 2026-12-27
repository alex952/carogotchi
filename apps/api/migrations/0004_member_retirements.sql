CREATE TABLE member_retirements (
  id TEXT NOT NULL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members (id),
  retired_at INTEGER NOT NULL,
  reactivated_at INTEGER,
  version INTEGER NOT NULL,
  CHECK (reactivated_at IS NULL OR reactivated_at >= retired_at)
) STRICT;
CREATE UNIQUE INDEX member_retirements_one_open ON member_retirements (member_id) WHERE reactivated_at IS NULL;
CREATE INDEX member_retirements_member ON member_retirements (member_id, retired_at);
