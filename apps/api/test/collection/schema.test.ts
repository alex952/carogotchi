/** Migration `0010_carogotchi_rest.sql`: its columns, its two checks and its index (E05-REQ-01). */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedAdult, seedCarogotchi } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { type Row, rows, update } from '../support/inspect';
import { seedWorld } from '../support/world';

beforeEach(resetDatabase);

const all = async (sql: string) => (await testEnv.DB.prepare(sql).all<Row>()).results;

describe('the columns of resting', () => {
  it('E05-REQ-01: `resting` is 0 unless it says otherwise, and `rested_at` may be empty', async () => {
    const columns = await all(
      'SELECT name, type, "notnull", dflt_value FROM pragma_table_info(\'carogotchis\')',
    );

    expect(columns.filter(({ name }) => name === 'resting' || name === 'rested_at')).toEqual([
      { name: 'resting', type: 'INTEGER', notnull: 1, dflt_value: '0' },
      { name: 'rested_at', type: 'INTEGER', notnull: 0, dflt_value: null },
    ]);
  });

  it('E05-REQ-01: the index has the Member, who rests and the order of arrival', async () => {
    const found = await all(
      "SELECT name FROM pragma_index_info('carogotchis_member_home') ORDER BY seqno",
    );

    expect(found.map(({ name }) => name)).toEqual(['member_id', 'resting', 'created_at', 'id']);
  });
});

describe('the checks', () => {
  it.each([
    ['resting without an instant', { resting: 1, rested_at: null }],
    ['at home with an instant', { resting: 0, rested_at: TEST_NOW }],
    ['`resting` of 2', { resting: 2, rested_at: TEST_NOW }],
    ['`resting` of -1', { resting: -1, rested_at: null }],
  ])('E05-REQ-01: refuses %s, when it is inserted and when it changes', async (_, values) => {
    const { kid } = await seedWorld();
    // Invalid on purpose: it is the table that has to refuse it.
    await expect(seedAdult(kid.id, values as never)).rejects.toThrow(/CHECK/);
    const pet = await seedAdult(kid.id);

    await expect(update('carogotchis', pet.id, values)).rejects.toThrow(/CHECK/);

    expect(await rows('carogotchis')).toEqual([pet]);
  });

  it('E05-REQ-01: accepts both pairs that agree', async () => {
    const { kid } = await seedWorld();
    const pet = await seedAdult(kid.id);

    await update('carogotchis', pet.id, { resting: 1, rested_at: TEST_NOW });
    await update('carogotchis', pet.id, { resting: 0, rested_at: null });

    expect(await rows('carogotchis')).toEqual([pet]);
  });
});

describe('the rows of before', () => {
  it('E05-REQ-01: what was there when it is applied is at home, and the checks hold for it', async () => {
    const migration = testEnv.TEST_MIGRATIONS.find(
      ({ name }) => name === '0010_carogotchi_rest.sql',
    );
    if (!migration) throw new Error('the migration of resting is not there');
    const before = 'carogotchis_before';
    const run = (sql: string) => testEnv.DB.prepare(sql).run();
    await run(
      `CREATE TABLE ${before} (id TEXT PRIMARY KEY, member_id TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT`,
    );
    try {
      await run(`INSERT INTO ${before} VALUES ('one', 'kid', 1)`);

      for (const sql of migration.queries) await run(sql.replaceAll('carogotchis', before));

      expect(await rows(before)).toEqual([
        { id: 'one', member_id: 'kid', created_at: 1, resting: 0, rested_at: null },
      ]);
      await expect(run(`UPDATE ${before} SET resting = 1`)).rejects.toThrow(/CHECK/);
    } finally {
      await run(`DROP TABLE ${before}`);
    }
  });

  it('E05-REQ-01: one inserted without the two columns is at home', async () => {
    const { kid } = await seedWorld();
    const { resting: _, rested_at: __, ...earlier } = await seedCarogotchi(kid.id);
    const columns = Object.keys(earlier);
    const id = crypto.randomUUID();

    await testEnv.DB.prepare(
      `INSERT INTO carogotchis (${columns}) VALUES (${columns.map(() => '?')})`,
    )
      .bind(...Object.values({ ...earlier, id }))
      .run();

    expect((await rows('carogotchis')).find((row) => row.id === id)).toMatchObject({
      resting: 0,
      rested_at: null,
    });
  });
});
