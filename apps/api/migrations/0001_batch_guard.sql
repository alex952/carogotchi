-- Detail of the D1 store adapter: a false guard inserts 0 and aborts the whole batch.
CREATE TABLE batch_guard (
  ok INTEGER NOT NULL CONSTRAINT batch_guard_ok CHECK (ok = 1)
) STRICT;
