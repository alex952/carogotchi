/** Migration `0012_social.sql` (E06-REQ-17) and the weekly clean-up of what it creates (E06-REQ-90). */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, NOW, setUp } from '../collection/setup';
import { seedBaby, seedCarogotchi, seedMany } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { type Row, rows, update } from '../support/inspect';
import { seedVisit, visited, visitRow, visits } from '../support/social';
import { VISIT_CLEAN_UP } from '../support/visit-clean-up';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const all = async (sql: string) => (await testEnv.DB.prepare(sql).all<Row>()).results;
const run = (sql: string) => testEnv.DB.prepare(sql).run();

describe('the table of visits', () => {
  it('E06-REQ-17: has four columns, all required, and its key', async () => {
    expect(
      await all('SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info(\'visits\')'),
    ).toEqual([
      { name: 'visitor_member_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { name: 'carogotchi_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 2 },
      { name: 'clan_day', type: 'TEXT', notnull: 1, dflt_value: null, pk: 3 },
      { name: 'visited_at', type: 'INTEGER', notnull: 1, dflt_value: null, pk: 0 },
    ]);
    const [table] = await all("SELECT sql FROM sqlite_master WHERE name = 'visits'");
    expect(String(table?.sql)).toMatch(/\)\s*STRICT\s*$/);
  });

  it('E06-REQ-17: refuses the same visit on the same Clan day, and only that', async () => {
    const { world } = await setUp();
    const { kid, tutor, other } = world;
    const [one, two] = [await seedBaby(other.id), await seedBaby(other.id)];
    await seedVisit(kid, one);

    await expect(seedVisit(kid, one, NOW + 1)).rejects.toThrow(/UNIQUE/);
    await seedVisit(kid, two);
    await seedVisit(tutor, one);
    await seedVisit(kid, one, NOW + DAY);

    expect(await visits()).toHaveLength(4);
  });

  it('E06-REQ-17: is of a Member and of a Carogotchi that exist', async () => {
    const { world } = await setUp();
    const pet = await seedBaby(world.other.id);

    await expect(seedVisit({ id: AN_UNKNOWN_ID }, pet)).rejects.toThrow(/FOREIGN KEY/);
    await expect(seedVisit(world.kid, { id: AN_UNKNOWN_ID })).rejects.toThrow(/FOREIGN KEY/);
  });
});

describe('the count of helps', () => {
  it('E06-REQ-17: is a whole number, 0 unless it says otherwise', async () => {
    const columns = await all(
      'SELECT name, type, "notnull", dflt_value FROM pragma_table_info(\'carogotchis\')',
    );

    expect(columns.filter(({ name }) => name === 'sick_help_count')).toEqual([
      { name: 'sick_help_count', type: 'INTEGER', notnull: 1, dflt_value: '0' },
    ]);
  });

  it('E06-REQ-17: is never less than 0', async () => {
    const { world } = await setUp();
    await expect(seedBaby(world.kid.id, { sick_help_count: -1 })).rejects.toThrow(/CHECK/);
    const pet = await seedBaby(world.kid.id);

    await expect(update('carogotchis', pet.id, { sick_help_count: -1 })).rejects.toThrow(/CHECK/);
    await update('carogotchis', pet.id, { sick_help_count: 2 });

    expect(await rows('carogotchis')).toEqual([{ ...pet, sick_help_count: 2 }]);
  });

  it('E06-REQ-17: the rows of before have 0 and nothing else changes in them', async () => {
    const migration = testEnv.TEST_MIGRATIONS.find(({ name }) => name === '0012_social.sql');
    if (!migration) throw new Error('the migration of social is not there');
    const alter = migration.queries.filter((sql) => /ALTER\s+TABLE/i.test(sql));
    expect(alter).toHaveLength(1);
    const before = 'carogotchis_before';
    await run(`CREATE TABLE ${before} (id TEXT PRIMARY KEY, version INTEGER NOT NULL) STRICT`);
    try {
      await run(`INSERT INTO ${before} VALUES ('one', 7), ('two', 1)`);

      for (const sql of alter) await run(sql.replaceAll('carogotchis', before));

      expect(await rows(before)).toEqual([
        { id: 'one', version: 7, sick_help_count: 0 },
        { id: 'two', version: 1, sick_help_count: 0 },
      ]);
    } finally {
      await run(`DROP TABLE ${before}`);
    }
  });

  it('E06-REQ-17: one inserted without it has 0', async () => {
    const { world } = await setUp();
    const { sick_help_count: _, ...earlier } = await seedCarogotchi(world.kid.id);
    const columns = Object.keys(earlier);
    const id = crypto.randomUUID();
    await testEnv.DB.prepare(
      `INSERT INTO carogotchis (${columns}) VALUES (${columns.map(() => '?')})`,
    )
      .bind(...Object.values({ ...earlier, id }))
      .run();

    expect((await rows('carogotchis')).find((row) => row.id === id)?.sick_help_count).toBe(0);
  });
});

describe('the weekly clean-up', () => {
  const cleanUp = (now: number) => run(VISIT_CLEAN_UP.replace(':now', String(now)));

  it('E06-REQ-90: deletes those of 7 days or more, and nothing else', async () => {
    const { world } = await setUp();
    const pet = await seedBaby(world.other.id);
    const WEEK = 7 * DAY;
    const ages = [0, 6 * DAY, WEEK - 1, WEEK, 8 * DAY, 30 * DAY];
    // Of different Members, because two of them are of the same Clan day.
    const visitors = [world.kid, world.tutor, world.admin, world.kid, world.tutor, world.admin];
    for (const [index, age] of ages.entries()) {
      await seedVisit(visitors[index] as (typeof visitors)[number], pet, NOW - age);
    }
    const [activity, usage] = [await rows('activity'), await rows('daily_usage')];

    await cleanUp(NOW);

    expect(
      (await visits()).map((row) => NOW - Number(row.visited_at)).sort((a, b) => a - b),
    ).toEqual([0, 6 * DAY, WEEK - 1]);
    expect(await rows('activity')).toEqual(activity);
    expect(await rows('daily_usage')).toEqual(usage);
    expect(await rows('carogotchis')).toHaveLength(1);
  });

  it('E06-REQ-90: those that it keeps are still written down once a day', async () => {
    const { world, phoneOf } = await setUp();
    const [one, two] = await seedMany(world.other.id, 2, NOW, { stage: 'baby' });
    await seedVisit(world.kid, { id: String(one) });
    await cleanUp(NOW);
    const phone = await phoneOf('kid');

    await visited(phone, String(one));
    await visited(phone, String(two));

    expect(await visits()).toHaveLength(2);
    expect(await visits()).toContainEqual(visitRow(world.kid, { id: String(two) }));
  });
});
