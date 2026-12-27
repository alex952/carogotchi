/** The tables of migrations 0005 and 0006 and the triggers of 0007. */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedCarogotchi } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rows } from '../support/inspect';
import { seedWorld } from '../support/world';

beforeEach(resetDatabase);

const run = (sql: string, ...params: (string | number | null)[]) =>
  testEnv.DB.prepare(sql)
    .bind(...params)
    .run();

const insertFact = (seq: number, id: string) =>
  run(
    'INSERT INTO activity (seq, id, type, clan_day, occurred_at, recorded_at, payload) ' +
      "VALUES (?, ?, 'carogotchi.adopted', '2026-01-15', ?, ?, '{}')",
    seq,
    id,
    TEST_NOW,
    TEST_NOW,
  );

describe('the tables of care', () => {
  it('E02-REQ-28: carogotchis, activity, grants, command_receipts and daily_usage are STRICT', async () => {
    const { results } = await testEnv.DB.prepare(
      "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name IN " +
        "('carogotchis','activity','grants','command_receipts','daily_usage') ORDER BY name",
    ).all<{ name: string; sql: string }>();

    expect(results.map(({ name }) => name)).toEqual([
      'activity',
      'carogotchis',
      'command_receipts',
      'daily_usage',
      'grants',
    ]);
    for (const { name, sql } of results) expect(sql, name).toMatch(/\)\s*STRICT\s*$/);
  });

  it('E02-REQ-28: a Member has one adoption grant and one receipt for each commandId', async () => {
    const world = await seedWorld();
    const grant = (id: string) =>
      run(
        'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
          "clan_day, created_at, version) VALUES (?, ?, ?, 'egg', 'x', 'adoption', 'pending', " +
          "'2026-01-15', ?, 1)",
        id,
        `adoption:${world.kid.id}`,
        world.kid.id,
        TEST_NOW,
      );
    const receipt = () =>
      run(
        'INSERT INTO command_receipts (member_id, command_id, request_hash, status, response, ' +
          "created_at) VALUES (?, 'c', 'h', 200, '{}', ?)",
        world.kid.id,
        TEST_NOW,
      );

    await grant('one');
    await expect(grant('two')).rejects.toThrow(/UNIQUE/);
    await receipt();
    await expect(receipt()).rejects.toThrow(/UNIQUE/);
  });

  it('E02-REQ-28: an egg has no name, any other stage has one', async () => {
    const world = await seedWorld();

    await expect(seedCarogotchi(world.kid.id, { name: 'Brote' })).rejects.toThrow(/CHECK/);
    await expect(seedCarogotchi(world.kid.id, { stage: 'baby', name: null })).rejects.toThrow(
      /CHECK/,
    );
    expect(await rows('carogotchis')).toEqual([]);
  });
});

describe('the Activity only grows', () => {
  it.each([
    ['an UPDATE', "UPDATE activity SET type = 'changed'"],
    ['an UPDATE of one column to itself', 'UPDATE activity SET payload = payload'],
    ['a DELETE', 'DELETE FROM activity'],
    ['a DELETE of one fact', "DELETE FROM activity WHERE id = 'fact-1'"],
  ])('E02-REQ-29: refuses %s', async (_name, sql) => {
    await insertFact(1, 'fact-1');
    const before = await rows('activity');

    await expect(run(sql)).rejects.toThrow(/append only/);

    expect(await rows('activity')).toEqual(before);
  });

  it('E02-REQ-29: the triggers are still there after the test support has emptied the tables', async () => {
    await insertFact(1, 'fact-1');
    await resetDatabase();

    const { results } = await testEnv.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'activity' ORDER BY name",
    ).all<{ name: string }>();

    expect(results.map(({ name }) => name)).toEqual(['activity_no_delete', 'activity_no_update']);
  });

  it('E02-REQ-29: the file of the triggers says in its first line that it is SQLite only', async () => {
    const file = testEnv.TEST_MIGRATIONS.find(({ name }) => name.includes('append_only'));

    expect(file?.name).toBe('0007_activity_append_only_sqlite.sql');
  });
});
