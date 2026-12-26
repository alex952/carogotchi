CREATE TABLE device_pass_members (
  device_pass_id TEXT NOT NULL REFERENCES device_passes (id),
  member_id TEXT NOT NULL REFERENCES members (id),
  last_entered_at INTEGER NOT NULL,
  PRIMARY KEY (device_pass_id, member_id)
) STRICT;

CREATE TABLE security_events (
  id TEXT NOT NULL PRIMARY KEY,
  type TEXT NOT NULL,
  member_id TEXT,
  family_id TEXT,
  device_pass_id TEXT,
  occurred_at INTEGER NOT NULL
) STRICT;
CREATE INDEX security_events_time ON security_events (occurred_at);
