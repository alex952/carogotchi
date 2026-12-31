/** Migration `0015_activity_seen.sql` (R343): up to where each Member has seen. */
import { beforeEach, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import type { Row } from '../support/inspect';
import { marks, seedMark } from '../support/wall';
import { AN_UNKNOWN_ID } from '../support/world';
import { returning } from './while-away-setup';

beforeEach(resetDatabase);

const all = async (sql: string) => (await testEnv.DB.prepare(sql).all<Row>()).results;

it('E08-REQ-30 (D-E08-22): has two columns, both required, none that says when, and is `STRICT`', async () => {
  const column = { notnull: 1, dflt_value: null };
  expect(
    await all(
      'SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info(\'activity_seen\')',
    ),
  ).toEqual([
    { name: 'member_id', type: 'TEXT', ...column, pk: 1 },
    { name: 'last_seen_seq', type: 'INTEGER', ...column, pk: 0 },
  ]);
  const [table] = await all("SELECT sql FROM sqlite_master WHERE name = 'activity_seen'");
  expect(String(table?.sql)).toMatch(/\)\s*STRICT\s*$/);
});

it('E08-REQ-30: one row for each Member, who exists', async () => {
  const { iris, noa } = await returning();
  const insert = (memberId: string | null, seq: unknown) =>
    testEnv.DB.prepare('INSERT INTO activity_seen (member_id, last_seen_seq) VALUES (?, ?)')
      .bind(memberId, seq)
      .run();
  await insert(iris.id, 0);

  await expect(insert(iris.id, 5)).rejects.toThrow(/UNIQUE/);
  await expect(insert(AN_UNKNOWN_ID, 5)).rejects.toThrow(/FOREIGN KEY/);
  await expect(insert(null, 5)).rejects.toThrow(/NOT NULL/);
  await expect(insert(noa.id, null)).rejects.toThrow(/NOT NULL/);
  await expect(insert(noa.id, -1)).rejects.toThrow(/CHECK/);
  await expect(insert(noa.id, 'ayer')).rejects.toThrow(/INTEGER/);
  expect(await marks()).toEqual([{ member_id: iris.id, last_seen_seq: 0 }]);
});

it('E08-REQ-68 (D-E08-23): a Member of before has no row, whatever has happened', async () => {
  const { iris, noa, did } = await returning();
  await did(noa, 'visit.made');
  expect(await marks()).toEqual([]);
  await seedMark(iris.id, 1);
  expect(await marks(), 'control').toHaveLength(1);
});
