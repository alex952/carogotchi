import { describe, expect, it } from 'vitest';
import { read, sources, stripComments, walk } from '../support/repo';
import { splitStatements } from '../support/sql';

const migrations = () =>
  walk('apps/api/migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort();

const stripSqlComments = (sql: string) => sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');

const statements = (file: string): string[] => splitStatements(read(file));

const STRUCTURE = /^(CREATE|ALTER|DROP)\b/i;
const DATA = /^(INSERT|UPDATE|DELETE)\b/i;

/** The string literals of some TypeScript that hold SQL. */
const sqlIn = (code: string): string[] =>
  (
    stripComments(code).match(/`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g) ?? []
  ).filter((literal) =>
    /\b(SELECT\b[\s\S]*\bFROM|INSERT\s+(OR\s+\w+\s+)?INTO|REPLACE\s+INTO|UPDATE\s+(OR\s+\w+\s+)?\S+\s+SET|DELETE\s+FROM|CREATE\s+(TABLE|INDEX|TRIGGER)|PRAGMA)\b/i.test(
      literal,
    ),
  );

/** SQL literals found in production TypeScript. */
const sqlLiterals = (): Array<[string, string]> =>
  sources().flatMap((file) => sqlIn(read(file)).map((sql): [string, string] => [file, sql]));

/** The only code that writes facts (AD-40). */
const ADAPTER = 'apps/api/src/platform/cloudflare/d1-store.ts';
const WRITES_ACTIVITY =
  /\b((INSERT|REPLACE)\s+(OR\s+\w+\s+)?INTO|UPDATE(\s+OR\s+\w+)?|DELETE\s+FROM)\s+["'`[]?activity\b/i;

const NOT_PORTABLE: ReadonlyArray<[string, RegExp]> = [
  // `REPLACE` deletes the old row without firing its delete triggers: it would get past those of
  // `activity` (AD-8).
  ['OR IGNORE/REPLACE', /\b(INSERT|UPDATE)\s+OR\s+(IGNORE|REPLACE)\b/i],
  ['REPLACE INTO', /\bREPLACE\s+INTO\b/i],
  ['rowid', /\b(rowid|last_insert_rowid)\b/i],
  ['AUTOINCREMENT', /\bAUTOINCREMENT\b/i],
  ['SQL date functions', /\b(strftime|datetime|unixepoch|julianday|date)\s*\(/i],
  ['JSON functions', /\bjson(_\w+)?\s*\(|->>?/i],
  ['COLLATE NOCASE', /\bCOLLATE\s+NOCASE\b/i],
  ['PRAGMA', /\bPRAGMA\b/i],
  ['virtual or temporary tables', /\bCREATE\s+(VIRTUAL|TEMP|TEMPORARY)\b/i],
  ['ATTACH', /\bATTACH\b/i],
];

describe('the statements of a migration', () => {
  const TRIGGER = `CREATE TRIGGER things_no_update BEFORE UPDATE ON things
BEGIN
  SELECT RAISE(ABORT, 'things; are -- append only');
  DELETE FROM others;
END`;
  const TABLE = 'CREATE TABLE things (id TEXT) STRICT';

  it('end at each `;`, with or without the last one', () => {
    expect(splitStatements(`${TABLE};\n\nCREATE INDEX a ON things (id);`)).toEqual([
      TABLE,
      'CREATE INDEX a ON things (id)',
    ]);
    expect(splitStatements(TABLE)).toEqual([TABLE]);
    expect(splitStatements(' \n-- Nothing yet;\n')).toEqual([]);
  });

  it.each([
    ['nothing', ''],
    ['a line break', '\n'],
    ['a line comment', '-- SQLite only; rewrite it.\n'],
    ['a block comment', '/* SQLite only;\n rewrite it. */ '],
    ['another statement', `${TABLE};\n\n`],
    ['another trigger', `${TRIGGER};\n\n-- And now:\n`],
  ])('keep a trigger whole after %s', (_name, before) => {
    const found = splitStatements(`${before}${TRIGGER};\n${TABLE};`);
    expect(found.slice(-2)).toEqual([TRIGGER, TABLE]);
    expect(found).toHaveLength(before.includes('CREATE') ? 3 : 2);
  });

  it('keep whole a trigger with a CASE that ends in it', () => {
    const trigger =
      'CREATE TRIGGER a AFTER INSERT ON b BEGIN SELECT CASE WHEN 1 THEN 2 END; SELECT 3; END';
    expect(splitStatements(`\n${trigger};\n${TABLE};`)).toEqual([trigger, TABLE]);
  });

  it('are not cut by a `;` or a comment mark inside a text', () => {
    const insert = `INSERT INTO things VALUES ('it''s; one -- text')`;
    expect(splitStatements(`${insert};${TABLE};`)).toEqual([insert, TABLE]);
  });
});

describe('migrations', () => {
  it('E01-REQ-06: are SQL files numbered 0001 onwards without gaps or repeats', () => {
    const files = migrations();
    expect(files.length).toBeGreaterThan(0);
    files.forEach((file, index) => {
      const prefix = String(index + 1).padStart(4, '0');
      expect(file).toMatch(new RegExp(`^apps/api/migrations/${prefix}_[a-z0-9_-]+\\.sql$`, 'i'));
    });
  });

  it('E01-REQ-06: only add tables, columns, indexes (and triggers)', () => {
    for (const file of migrations()) {
      for (const statement of statements(file)) {
        expect(statement, `${file} removes or renames`).not.toMatch(
          /^DROP\b|^ALTER\s+TABLE\s+\S+\s+(DROP|RENAME)\b/i,
        );
        if (STRUCTURE.test(statement)) {
          expect(statement, `${file} changes structure in another way`).toMatch(
            /^(CREATE\s+(TABLE|(UNIQUE\s+)?INDEX|TRIGGER)\b|ALTER\s+TABLE\s+\S+\s+ADD\b)/i,
          );
        }
      }
    }
  });

  it('E01-REQ-127: each holds only structure or only data', () => {
    for (const file of migrations()) {
      const kinds = statements(file).map((s) =>
        STRUCTURE.test(s) ? 'structure' : DATA.test(s) ? 'data' : `unrecognised: ${s}`,
      );
      expect([['structure'], ['data']], file).toContainEqual([...new Set(kinds)]);
    }
  });

  it('E01-REQ-126: create STRICT tables', () => {
    const tables = migrations().flatMap((file) =>
      statements(file)
        .filter((s) => /^CREATE\s+TABLE\b/i.test(s))
        .map((s): [string, string] => [file, s]),
    );
    expect(tables.length, 'batch_guard at least').toBeGreaterThan(0);
    for (const [file, table] of tables) {
      expect(table, file).toMatch(/\)\s*(WITHOUT\s+ROWID\s*,\s*)?STRICT\b/i);
    }
  });

  it.each(NOT_PORTABLE)('E01-REQ-126: no %s in migrations or code', (_name, pattern) => {
    const inMigrations = migrations().filter((f) => pattern.test(stripSqlComments(read(f))));
    const inCode = sqlLiterals()
      .filter(([, sql]) => pattern.test(sql))
      .map(([file, sql]) => `${file}: ${sql}`);
    expect([...inMigrations, ...inCode]).toEqual([]);
  });
});

it('E08-REQ-15 (R291): `0014` adds the two indexes of the Muro of a Family, and nothing else', () => {
  const file = 'apps/api/migrations/0014_activity_wall_indexes.sql';
  const found = statements(file).map((sql) => stripSqlComments(sql).replace(/\s+/g, ' ').trim());

  expect(found.sort()).toEqual([
    'CREATE INDEX activity_actor_family ON activity (actor_family_id, occurred_at, id)',
    'CREATE INDEX activity_owner_family ON activity (owner_family_id, occurred_at, id)',
  ]);
});

it('E08-REQ-30, E08-REQ-68 (R343): `0015` creates the table of the marks, and nothing else', () => {
  const file = 'apps/api/migrations/0015_activity_seen.sql';
  const found = statements(file).map((sql) => stripSqlComments(sql).replace(/\s+/g, ' ').trim());

  // Neither an index nor any data: whoever has no row has seen nothing (D-E08-23).
  expect(found).toEqual([
    'CREATE TABLE activity_seen ( member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id), ' +
      'last_seen_seq INTEGER NOT NULL CHECK (last_seen_seq >= 0) ) STRICT',
  ]);
});

it('E08-REQ-72 (R400): `0016` adds the index of the ranking, and nothing else', () => {
  const file = 'apps/api/migrations/0016_activity_actor_day.sql';
  const found = statements(file).map((sql) => stripSqlComments(sql).replace(/\s+/g, ' ').trim());

  expect(found).toEqual([
    'CREATE INDEX activity_actor_day ON activity (actor_member_id, clan_day, type)',
  ]);
});

describe('the Activity only grows (E02-REQ-29)', () => {
  it('no code but the store adapter writes in it, and that one only inserts', () => {
    const writers = sqlLiterals().filter(([, sql]) => WRITES_ACTIVITY.test(sql));
    expect(writers.map(([file]) => file)).toEqual([ADAPTER]);
    expect(writers[0]?.[1]).toMatch(/^`INSERT INTO activity\b/);
  });

  it('no migration writes in it', () => {
    const writes = migrations().flatMap((file) =>
      statements(file).filter(
        (sql) => !/^CREATE\s+TRIGGER\b/i.test(sql) && WRITES_ACTIVITY.test(sql),
      ),
    );
    expect(writes).toEqual([]);
  });

  it.each([
    'REPLACE INTO activity (seq) VALUES (1)',
    'REPLACE INTO "activity" (seq) VALUES (1)',
    'INSERT OR REPLACE INTO activity (seq) VALUES (1)',
    'UPDATE OR REPLACE activity SET seq = 1',
    "UPDATE activity SET type = ''",
    'DELETE FROM activity',
    'INSERT INTO activity (seq) VALUES (1)',
  ])('the scan sees %s', (sql) => {
    const [found] = sqlIn(`store.query(\`${sql}\`)`);
    expect(found).toMatch(WRITES_ACTIVITY);
    const refused = NOT_PORTABLE.some(([, pattern]) => pattern.test(found ?? ''));
    expect(refused).toBe(/\bREPLACE\b/.test(sql));
  });

  it('the scan leaves reads and other tables alone', () => {
    for (const sql of ['SELECT id FROM activity', 'DELETE FROM activity_views']) {
      expect(sqlIn(`'${sql}'`)).toHaveLength(1);
      expect(sql).not.toMatch(WRITES_ACTIVITY);
    }
  });
});
