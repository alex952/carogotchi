/** Migration `0013_friendships.sql` (E07-REQ-08): the table of the pairs. */
import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../collection/setup';
import { seedBaby } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { friendships, HIGHER_ID, LOWER_ID, seedFriendship } from '../support/friendship';
import { type Row, update } from '../support/inspect';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const all = async (sql: string) => (await testEnv.DB.prepare(sql).all<Row>()).results;

async function pair() {
  const { world } = await setUp();
  const low = await seedBaby(world.kid.id, { id: LOWER_ID });
  const high = await seedBaby(world.other.id, { id: HIGHER_ID });
  return { world, low, high };
}

it('E07-REQ-08 (R156): has its ten columns, all of them required, and is `STRICT`', async () => {
  const found = await all(
    'SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info(\'friendships\')',
  );
  const column = (name: string, type: string, changes: object = {}) => ({
    name,
    type,
    notnull: 1,
    dflt_value: null,
    pk: 0,
    ...changes,
  });
  expect(found).toEqual([
    column('id', 'TEXT', { pk: 1 }),
    column('carogotchi_a_id', 'TEXT'),
    column('carogotchi_b_id', 'TEXT'),
    column('cross_family', 'INTEGER'),
    column('points', 'INTEGER'),
    column('level', 'INTEGER'),
    column('milestones_granted', 'INTEGER', { dflt_value: '0' }),
    column('created_at', 'INTEGER'),
    column('last_date_at', 'INTEGER'),
    column('version', 'INTEGER'),
  ]);
  const [table] = await all("SELECT sql FROM sqlite_master WHERE name = 'friendships'");
  expect(String(table?.sql)).toMatch(/\)\s*STRICT\s*$/);
});

it('E07-REQ-08: finds a pair by either of the two', async () => {
  const indexes = await all(
    'SELECT list.name, list."unique", info.name AS "column", info.seqno AS place ' +
      "FROM pragma_index_list('friendships') AS list, pragma_index_info(list.name) AS info " +
      'ORDER BY list.name, info.seqno',
  );
  expect(indexes.filter(({ name }) => name === 'friendships_b')).toEqual([
    { name: 'friendships_b', unique: 0, column: 'carogotchi_b_id', place: 0 },
  ]);
  const ofPair = indexes.filter(({ name }) =>
    indexes.some((one) => one.name === name && one.column === 'carogotchi_a_id'),
  );
  expect(ofPair).toMatchObject([
    { unique: 1, column: 'carogotchi_a_id' },
    { unique: 1, column: 'carogotchi_b_id' },
  ]);
});

it('E07-REQ-08 (R156): there is one row for each pair, and one of them can be in several', async () => {
  const { world, low, high } = await pair();
  const third = await seedBaby(world.other.id);
  await seedFriendship(low, high, 3);

  await expect(seedFriendship(high, low, 0)).rejects.toThrow(/UNIQUE/);
  await seedFriendship(low, third, 0);
  await seedFriendship(third, high, 0);

  expect(await friendships()).toHaveLength(3);
});

it('E07-REQ-08 (R156): the lower id goes first, and nobody is their own friend', async () => {
  const { low, high } = await pair();

  for (const changes of [
    { carogotchi_a_id: high.id, carogotchi_b_id: low.id },
    { carogotchi_a_id: low.id, carogotchi_b_id: low.id },
  ]) {
    await expect(seedFriendship(low, high, 0, changes)).rejects.toThrow(/CHECK/);
  }
  expect(await friendships()).toEqual([]);
});

it.each([
  ['cross_family', -1],
  ['cross_family', 2],
  ['points', -1],
  ['level', -1],
  ['level', 6],
  ['milestones_granted', -1],
])('E07-REQ-08: `%s` is never %i', async (column, value) => {
  const { low, high } = await pair();
  await expect(seedFriendship(low, high, 0, { [column]: value })).rejects.toThrow(/CHECK/);

  // Nor later on.
  const { id } = await seedFriendship(low, high, 0);
  await expect(update('friendships', id, { [column]: value })).rejects.toThrow(/CHECK/);
});

it('E07-REQ-08: at both ends of what each one admits', async () => {
  const { low, high } = await pair();
  const { id } = await seedFriendship(low, high, 0, { cross_family: 0, level: 0 });
  await update('friendships', id, {
    cross_family: 1,
    points: 100_000,
    level: 5,
    milestones_granted: 3000,
  });
  expect(await friendships()).toMatchObject([{ points: 100_000, level: 5 }]);
});

it.each(['points', 'level', 'cross_family', 'created_at', 'last_date_at', 'version'])(
  'E07-REQ-08: `%s` takes no text',
  async (column) => {
    const { low, high } = await pair();
    // Text that is no number: `STRICT` refuses it.
    await expect(seedFriendship(low, high, 0, { [column]: 'some' })).rejects.toThrow();
  },
);

it('E07-REQ-08: both are Carogotchis that exist', async () => {
  const { low } = await pair();
  await expect(seedFriendship(low, { id: AN_UNKNOWN_ID }, 0)).rejects.toThrow(/FOREIGN KEY/);
});

it('E07-REQ-08: without saying it, no milestone has been granted', async () => {
  const { low, high } = await pair();
  await testEnv.DB.prepare(
    `INSERT INTO friendships (id, carogotchi_a_id, carogotchi_b_id, cross_family, points, level,
       created_at, last_date_at, version) VALUES ('one', ?, ?, 1, 0, 0, 1, 1, 1)`,
  )
    .bind(low.id, high.id)
    .run();
  expect(await friendships()).toMatchObject([{ milestones_granted: 0 }]);
});
