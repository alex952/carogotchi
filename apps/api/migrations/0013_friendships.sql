-- One row for each pair of Carogotchis, in ascending order of their ids (AD-100). It is never deleted.
CREATE TABLE friendships (
  id TEXT NOT NULL PRIMARY KEY,
  carogotchi_a_id TEXT NOT NULL REFERENCES carogotchis (id),
  carogotchi_b_id TEXT NOT NULL REFERENCES carogotchis (id),
  cross_family INTEGER NOT NULL CHECK (cross_family IN (0, 1)),
  points INTEGER NOT NULL CHECK (points >= 0),
  level INTEGER NOT NULL CHECK (level BETWEEN 0 AND 5),
  milestones_granted INTEGER NOT NULL DEFAULT 0 CHECK (milestones_granted >= 0),
  created_at INTEGER NOT NULL,
  last_date_at INTEGER NOT NULL,
  version INTEGER NOT NULL,
  CHECK (carogotchi_a_id < carogotchi_b_id),
  UNIQUE (carogotchi_a_id, carogotchi_b_id)
) STRICT;
CREATE INDEX friendships_b ON friendships (carogotchi_b_id);
