CREATE TABLE clans (
  id TEXT NOT NULL PRIMARY KEY,
  singleton INTEGER NOT NULL UNIQUE CHECK (singleton = 1),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL
) STRICT;

CREATE TABLE families (
  id TEXT NOT NULL PRIMARY KEY,
  clan_id TEXT NOT NULL REFERENCES clans (id),
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL
) STRICT;
CREATE UNIQUE INDEX families_name ON families (clan_id, name_key);

CREATE TABLE family_codes (
  id TEXT NOT NULL PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families (id),
  code_hmac TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('active', 'replaced', 'annulled')),
  created_at INTEGER NOT NULL,
  ended_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (ended_at IS NULL))
) STRICT;
CREATE UNIQUE INDEX family_codes_one_active ON family_codes (family_id) WHERE status = 'active';
CREATE INDEX family_codes_family ON family_codes (family_id, ended_at);

CREATE TABLE members (
  id TEXT NOT NULL PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families (id),
  display_name TEXT NOT NULL,
  display_name_key TEXT NOT NULL,
  avatar_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('member', 'family_admin', 'clan_admin')),
  status TEXT NOT NULL CHECK (status IN ('active', 'retired')),
  pin_salt TEXT,
  pin_hmac TEXT,
  pin_temporary INTEGER NOT NULL CHECK (pin_temporary IN (0, 1)),
  pin_failed_count INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_count >= 0),
  pin_locked_until INTEGER,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (pin_hmac IS NOT NULL)),
  CHECK ((pin_hmac IS NULL) = (pin_salt IS NULL))
) STRICT;
CREATE UNIQUE INDEX members_active_name ON members (family_id, display_name_key) WHERE status = 'active';
CREATE UNIQUE INDEX members_one_clan_admin ON members (role) WHERE role = 'clan_admin';
CREATE INDEX members_family ON members (family_id, status);

CREATE TABLE device_passes (
  id TEXT NOT NULL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  family_id TEXT NOT NULL REFERENCES families (id),
  family_code_id TEXT NOT NULL REFERENCES family_codes (id),
  status TEXT NOT NULL CHECK (status IN ('active', 'annulled', 'released')),
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  ended_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (ended_at IS NULL))
) STRICT;
CREATE INDEX device_passes_family ON device_passes (family_id, status);

CREATE TABLE sessions (
  id TEXT NOT NULL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL REFERENCES members (id),
  device_pass_id TEXT NOT NULL REFERENCES device_passes (id),
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  pin_verified_at INTEGER NOT NULL,
  pin_failed_count INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_count >= 0),
  version INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_member ON sessions (member_id);
CREATE INDEX sessions_device_pass ON sessions (device_pass_id);
