CREATE TABLE item_stacks (
  member_id TEXT NOT NULL REFERENCES members (id),
  item_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  version INTEGER NOT NULL,
  PRIMARY KEY (member_id, item_id)
) STRICT;
