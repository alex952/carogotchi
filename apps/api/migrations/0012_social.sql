-- The helps accepted since it is sick: 0 while it is not (AD-92).
ALTER TABLE carogotchis ADD COLUMN sick_help_count INTEGER NOT NULL DEFAULT 0 CHECK (sick_help_count >= 0);

-- Who has visited whom on each Clan day. The weekly clean-up deletes those of more than 7 days (AD-99).
CREATE TABLE visits (
  visitor_member_id TEXT NOT NULL REFERENCES members (id),
  carogotchi_id TEXT NOT NULL REFERENCES carogotchis (id),
  clan_day TEXT NOT NULL,
  visited_at INTEGER NOT NULL,
  PRIMARY KEY (visitor_member_id, carogotchi_id, clan_day)
) STRICT;
