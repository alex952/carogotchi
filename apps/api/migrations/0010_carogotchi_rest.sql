ALTER TABLE carogotchis ADD COLUMN resting INTEGER NOT NULL DEFAULT 0 CHECK (resting IN (0, 1));
-- After the column above, which its check names.
ALTER TABLE carogotchis ADD COLUMN rested_at INTEGER CHECK ((resting = 1) = (rested_at IS NOT NULL));
CREATE INDEX carogotchis_member_home ON carogotchis (member_id, resting, created_at, id);
