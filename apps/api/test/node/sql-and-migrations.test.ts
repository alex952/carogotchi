import { describe, expect, it } from 'vitest';
import { read, sources, stripComments, walk } from '../support/repo';

const migrations = () =>
  walk('apps/api/migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort();

const stripSqlComments = (sql: string) => sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');

/** Splits on `;`, keeping a trigger body together. */
function statements(file: string): string[] {
  const sql = stripSqlComments(read(file));
  const found = sql.match(/CREATE\s+TRIGGER[\s\S]*?\bEND\s*;|[^;]+;?/gi) ?? [];
  return found.map((s) => s.trim().replace(/;$/, '')).filter(Boolean);
}

const STRUCTURE = /^(CREATE|ALTER|DROP)\b/i;
const DATA = /^(INSERT|UPDATE|DELETE)\b/i;

/** SQL literals found in production TypeScript. */
function sqlLiterals(): Array<[string, string]> {
  return sources().flatMap((file) => {
    const literals = stripComments(read(file)).match(
      /`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g,
    );
    return (literals ?? [])
      .filter((l) =>
        /\b(SELECT\b[\s\S]*\bFROM|INSERT\s+(OR\s+\w+\s+)?INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+(TABLE|INDEX|TRIGGER)|PRAGMA)\b/i.test(
          l,
        ),
      )
      .map((l): [string, string] => [file, l]);
  });
}

const NOT_PORTABLE: ReadonlyArray<[string, RegExp]> = [
  ['INSERT OR IGNORE/REPLACE', /\bINSERT\s+OR\s+(IGNORE|REPLACE)\b/i],
  ['rowid', /\b(rowid|last_insert_rowid)\b/i],
  ['AUTOINCREMENT', /\bAUTOINCREMENT\b/i],
  ['SQL date functions', /\b(strftime|datetime|unixepoch|julianday|date)\s*\(/i],
  ['JSON functions', /\bjson(_\w+)?\s*\(|->>?/i],
  ['COLLATE NOCASE', /\bCOLLATE\s+NOCASE\b/i],
  ['PRAGMA', /\bPRAGMA\b/i],
  ['virtual or temporary tables', /\bCREATE\s+(VIRTUAL|TEMP|TEMPORARY)\b/i],
  ['ATTACH', /\bATTACH\b/i],
];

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
