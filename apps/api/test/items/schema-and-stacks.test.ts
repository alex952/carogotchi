/** Migration 0009 and the only statement that adds to a stack (AD-62). */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { seedStack, stacksOf } from '../support/items';
import { createD1Store, grantStatements } from '../support/seams';
import { AN_UNKNOWN_ID, seedWorld } from '../support/world';

beforeEach(resetDatabase);

const insert = (...values: (string | number | null)[]) =>
  testEnv.DB.prepare(
    'INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES (?, ?, ?, ?)',
  )
    .bind(...values)
    .run();

const save = (memberId: string, itemId: string) =>
  createD1Store(testEnv.DB).commitBatch({
    guards: [],
    statements: grantStatements(memberId, itemId),
  });

describe('migration 0009', () => {
  it('E04-REQ-07: is `0009_item_stacks.sql`, and only creates its STRICT table', async () => {
    const [file, ...others] = testEnv.TEST_MIGRATIONS.filter(({ name }) => name.startsWith('0009'));
    expect(others).toEqual([]);
    expect(file?.name).toBe('0009_item_stacks.sql');
    expect(file?.queries).toHaveLength(1);

    const found = await testEnv.DB.prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'item_stacks'",
    ).first<string>('sql');
    expect(found).toMatch(/\)\s*STRICT\s*$/);
  });

  it('E04-REQ-07: the four columns, required, with the Member and the item as the key', async () => {
    const { results } = await testEnv.DB.prepare('PRAGMA table_info(item_stacks)').all<{
      name: string;
      type: string;
      notnull: number;
      pk: number;
    }>();

    expect(results.map(({ name, type, notnull, pk }) => [name, type, notnull, pk])).toEqual([
      ['member_id', 'TEXT', 1, 1],
      ['item_id', 'TEXT', 1, 2],
      ['quantity', 'INTEGER', 1, 0],
      ['version', 'INTEGER', 1, 0],
    ]);
  });

  it('E04-REQ-07: accepts 0, and refuses a negative quantity, also on a change', async () => {
    const { kid } = await seedWorld();
    await insert(kid.id, 'baya', 0, 1);

    await expect(insert(kid.id, 'sopa', -1, 1)).rejects.toThrow(/CHECK/);
    await expect(
      testEnv.DB.prepare('UPDATE item_stacks SET quantity = quantity - 1').run(),
    ).rejects.toThrow(/CHECK/);

    expect(await stacksOf(kid.id)).toMatchObject([{ item_id: 'baya', quantity: 0 }]);
  });

  it('E04-REQ-07: one stack for each Member and item, of a Member who exists', async () => {
    const { kid, other } = await seedWorld();
    await insert(kid.id, 'baya', 1, 1);
    await insert(kid.id, 'sopa', 1, 1);
    await insert(other.id, 'baya', 1, 1);

    await expect(insert(kid.id, 'baya', 1, 1)).rejects.toThrow(/UNIQUE/);
    await expect(insert(AN_UNKNOWN_ID, 'baya', 1, 1)).rejects.toThrow(/FOREIGN KEY/);
    await expect(insert(kid.id, 'cometa', 'three', 1)).rejects.toThrow();
    await expect(insert(kid.id, 'cometa', null, 1)).rejects.toThrow(/NOT NULL/);
  });
});

describe('`grantStatements`', () => {
  it('E04-REQ-08: twice the same item leaves one row with quantity 2 and version 2', async () => {
    const { kid } = await seedWorld();

    await save(kid.id, 'baya');
    expect(await stacksOf(kid.id)).toEqual([
      { member_id: kid.id, item_id: 'baya', quantity: 1, version: 1 },
    ]);
    await save(kid.id, 'baya');

    expect(await stacksOf(kid.id)).toEqual([
      { member_id: kid.id, item_id: 'baya', quantity: 2, version: 2 },
    ]);
  });

  it('E04-REQ-08: twice in one batch counts twice', async () => {
    const { kid } = await seedWorld();

    await createD1Store(testEnv.DB).commitBatch({
      guards: [],
      statements: [...grantStatements(kid.id, 'baya'), ...grantStatements(kid.id, 'baya')],
    });

    expect(await stacksOf(kid.id)).toMatchObject([{ quantity: 2, version: 2 }]);
  });

  it('E04-REQ-08: adds one to what there is, also from 0, without a limit', async () => {
    const { kid } = await seedWorld();
    await seedStack(kid.id, 'baya', 0);
    await seedStack(kid.id, 'sopa', 9999);

    await save(kid.id, 'baya');
    await save(kid.id, 'sopa');

    expect(await stacksOf(kid.id)).toMatchObject([
      { item_id: 'baya', quantity: 1, version: 2 },
      { item_id: 'sopa', quantity: 10_000, version: 2 },
    ]);
  });

  it('E04-REQ-08: does not touch another item nor another Member', async () => {
    const { kid, other } = await seedWorld();
    await seedStack(kid.id, 'sopa', 3);
    await seedStack(other.id, 'baya', 4);

    await save(kid.id, 'baya');

    expect(await stacksOf(kid.id)).toMatchObject([
      { item_id: 'baya', quantity: 1 },
      { item_id: 'sopa', quantity: 3, version: 1 },
    ]);
    expect(await stacksOf(other.id)).toMatchObject([{ quantity: 4, version: 1 }]);
  });
});
