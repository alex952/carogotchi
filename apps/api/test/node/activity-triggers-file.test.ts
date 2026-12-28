/** The triggers of the Activity are SQLite only and say so (AD-22). */
import { describe, expect, it } from 'vitest';
import { read } from '../support/repo';
import { splitStatements } from '../support/sql';

const FILE = 'apps/api/migrations/0007_activity_append_only_sqlite.sql';

describe('the file of the triggers of activity', () => {
  it('E02-REQ-29: says in its first line that it is for SQLite and holds only the two triggers', () => {
    const sql = read(FILE);

    expect(sql.split('\n')[0]).toMatch(/^--.*SQLite/);
    const statements = splitStatements(sql);
    expect(statements).toHaveLength(2);
    for (const statement of statements) {
      expect(statement).toMatch(/^CREATE TRIGGER activity_no_(update|delete) BEFORE/);
    }
  });
});
