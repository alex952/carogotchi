/** `spend`, `quantityOf` and the guard `itemQuantityAtLeast`, and the batch of a use (AD-61, AD-62). */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { factTypes, success } from '../support/adoption';
import { type CarogotchiSeed, facts, takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rowById } from '../support/inspect';
import { forgetItemGrants, seedStack, stacksOf, takeCareWith } from '../support/items';
import {
  createD1Store,
  grantStatements,
  guards,
  quantityOf,
  RetryableStoreError,
  type Statement,
  type Store,
  spend,
} from '../support/seams';
import { AN_UNKNOWN_ID, seedWorld } from '../support/world';
import { holder, stackOf } from './setup';

beforeEach(resetDatabase);

const store = () => createD1Store(testEnv.DB);

/** Something else that E06 would write in the batch of a gift. */
const rename = (memberId: string): Statement => ({
  sql: 'UPDATE members SET display_name = ? WHERE id = ?',
  params: ['Regalada', memberId],
});

const nameOf = async (memberId: string) => (await rowById('members', memberId))?.display_name;

describe('the guard `itemQuantityAtLeast`', () => {
  /** Whether a batch with only that guard is accepted, and what it leaves. */
  async function holds(memberId: string, itemId: string, min: number) {
    const { kid } = context;
    const batch = store().commitBatch({
      guards: [guards.itemQuantityAtLeast(memberId, itemId, min)],
      statements: [rename(kid.id)],
    });
    const error = await batch.then(
      () => undefined,
      (reason: unknown) => reason,
    );
    if (error) expect(error).toBeInstanceOf(RetryableStoreError);
    expect(await nameOf(kid.id)).toBe(error ? kid.display_name : 'Regalada');
    return !error;
  }
  let context: Awaited<ReturnType<typeof seedWorld>>;
  beforeEach(async () => {
    context = await seedWorld();
  });

  it.each([
    [3, 1, true],
    [3, 3, true],
    [3, 4, false],
    [1, 1, true],
    [0, 1, false],
    [0, 0, true],
  ])('E04-REQ-39: with %i units and `min` %i it is %s', async (quantity, min, expected) => {
    await seedStack(context.kid.id, 'baya', quantity);

    expect(await holds(context.kid.id, 'baya', min)).toBe(expected);
  });

  it.each([0, 1])('E04-REQ-39: without a row it does not hold, with `min` %i', async (min) => {
    expect(await holds(context.kid.id, 'baya', min)).toBe(false);
  });

  it('E04-REQ-39: another item, or the stack of another Member, do not count', async () => {
    await seedStack(context.kid.id, 'sopa', 5);
    await seedStack(context.other.id, 'baya', 5);

    expect(await holds(context.kid.id, 'baya', 1)).toBe(false);
  });

  it('E04-REQ-39: leaves `batch_guard` empty and the store working after it fails', async () => {
    await seedStack(context.kid.id, 'baya', 1);
    expect(await holds(context.kid.id, 'baya', 2)).toBe(false);

    const left = await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM batch_guard').first('n');
    expect(left).toBe(0);
    expect(await holds(context.kid.id, 'baya', 1)).toBe(true);
  });
});

describe('`spend`', () => {
  /** A batch of whatever module spends the item. */
  const save = (memberId: string, itemId: string, ...others: Statement[]) => {
    const { guard, statement } = spend(memberId, itemId);
    return store().commitBatch({ guards: [guard], statements: [statement, ...others] });
  };

  it('E04-REQ-40: gives the guard, as a name and data, and one statement', () => {
    const found = spend('someone', 'baya');

    expect(Object.keys(found).sort()).toEqual(['guard', 'statement']);
    expect(found.guard).toEqual({
      name: 'itemQuantityAtLeast',
      memberId: 'someone',
      itemId: 'baya',
      min: 1,
    });
    expect(found.statement.sql.replace(/\s+/g, ' ').trim()).toMatch(/^UPDATE item_stacks SET /);
    expect(found.statement.sql, 'the values go as parameters').not.toContain('someone');
  });

  it('E04-REQ-39, E04-REQ-40: takes one away and adds one to `version`, in any batch', async () => {
    const { kid, other } = await seedWorld();
    await seedStack(kid.id, 'baya', 2);
    await seedStack(kid.id, 'sopa', 2);
    await seedStack(other.id, 'baya', 2);

    await save(kid.id, 'baya', rename(kid.id));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 2 });
    expect(await stackOf(kid.id, 'sopa')).toEqual({ quantity: 2, version: 1 });
    expect(await stackOf(other.id, 'baya')).toEqual({ quantity: 2, version: 1 });
    expect(await nameOf(kid.id)).toBe('Regalada');
  });

  it('E04-REQ-39: the last one leaves the row with 0, and the next one fails with its batch', async () => {
    const { kid } = await seedWorld();
    await seedStack(kid.id, 'baya', 1);

    await save(kid.id, 'baya');
    await expect(save(kid.id, 'baya', rename(kid.id))).rejects.toBeInstanceOf(RetryableStoreError);

    expect(await stacksOf(kid.id)).toEqual([
      { member_id: kid.id, item_id: 'baya', quantity: 0, version: 2 },
    ]);
    expect(await nameOf(kid.id)).toBe(kid.display_name);
  });

  it('E04-REQ-40: another guard of the batch that fails spends nothing', async () => {
    const { kid } = await seedWorld();
    await seedStack(kid.id, 'baya', 1);
    const { guard, statement } = spend(kid.id, 'baya');

    await expect(
      store().commitBatch({
        guards: [guard, guards.memberActive(AN_UNKNOWN_ID)],
        statements: [statement],
      }),
    ).rejects.toThrow();

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 1 });
  });

  it('E04-REQ-39: two at once of the last one: one is saved, and never less than 0', async () => {
    const { kid } = await seedWorld();
    await seedStack(kid.id, 'baya', 1);

    const results = await Promise.allSettled([save(kid.id, 'baya'), save(kid.id, 'baya')]);

    expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
  });

  it('E04-REQ-39: a spend and a win of the same item in one batch leave what there was', async () => {
    const { kid } = await seedWorld();
    await seedStack(kid.id, 'baya', 1);

    await save(kid.id, 'baya', ...grantStatements(kid.id, 'baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 3 });
  });
});

describe('`quantityOf`', () => {
  it('E04-REQ-42: how many the Member has of that item: 0 without a stack', async () => {
    const { kid, other } = await seedWorld();
    await seedStack(kid.id, 'baya', 12);
    await seedStack(kid.id, 'sopa', 0);
    await seedStack(other.id, 'pelota', 3);

    expect(await quantityOf(store(), kid.id, 'baya')).toBe(12);
    expect(await quantityOf(store(), kid.id, 'sopa')).toBe(0);
    expect(await quantityOf(store(), kid.id, 'pelota')).toBe(0);
    expect(await quantityOf(store(), AN_UNKNOWN_ID, 'baya')).toBe(0);
  });
});

/** The table that a statement writes. */
const tableOf = (sql: string) => /^\s*(?:INSERT INTO|UPDATE)\s+(\w+)/i.exec(sql)?.[1];

describe('the batch of a use', () => {
  type Batch = Parameters<Store['commitBatch']>[0];

  /** The one batch with guards of that command. */
  async function batchOf(
    phone: Parameters<typeof takeCareWith>[0],
    send: (watched: typeof phone) => Promise<Response>,
  ): Promise<Batch> {
    const real = store();
    const batches: Batch[] = [];
    const watching: Store = {
      ping: () => real.ping(),
      query: ((...args: Parameters<Store['query']>) => real.query(...args)) as Store['query'],
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };
    const { clock, seed } = phone.app;
    await success(await send(sameBrowser(phone, { store: watching, clock, seed })));
    expect(batches).toHaveLength(1);
    return batches[0] as Batch;
  }

  it.each<[string, string, CarogotchiSeed, number]>([
    ['feed', 'baya', {}, 1],
    ['play', 'pelota', {}, 2],
    ['heal', 'tirita', { food: 0, wellbeing: 'sick' }, 1],
  ])(
    'E04-REQ-39: `%s` with `%s`: the Carogotchi, the spend, each grant, the use of the day and the receipt',
    async (action, itemId, seed, wins) => {
      const { phone, pet, kid } = await holder({ [itemId]: 1 }, seed);
      await forgetItemGrants(kid.id);

      const batch = await batchOf(phone, (one) => takeCareWith(one, pet.id, action, itemId));

      expect(batch.guards.map(({ name }) => name)).toEqual([
        'memberActive',
        'versionIs',
        'itemQuantityAtLeast',
        'usageBelow',
      ]);
      const { guard, statement } = spend(kid.id, itemId);
      expect(batch.guards[2]).toEqual(guard);
      expect(batch.guards[0]).toMatchObject({ memberId: kid.id });
      expect(batch.statements[1]).toEqual(statement);
      expect(batch.statements.map(({ sql }) => tableOf(sql))).toEqual([
        'carogotchis',
        'item_stacks',
        ...Array.from({ length: wins }, () => ['grants', 'item_stacks']).flat(),
        'daily_usage',
        'command_receipts',
      ]);
      expect(await factTypes()).toEqual([
        'care.performed',
        ...(action === 'heal' ? ['carogotchi.recovered'] : []),
        'item.used',
        ...Array.from({ length: wins }, () => 'item.granted'),
      ]);
    },
  );

  it('E04-REQ-39: one that wins nothing has only the spend between the pet and the use', async () => {
    const { phone, pet } = await holder({ baya: 1 });

    const batch = await batchOf(phone, (one) => takeCareWith(one, pet.id, 'feed', 'baya'));

    expect(batch.statements.map(({ sql }) => tableOf(sql))).toEqual([
      'carogotchis',
      'item_stacks',
      'daily_usage',
      'command_receipts',
    ]);
  });

  it('E04-REQ-47: without an item it is that of story 4.1, also with items in the backpack', async () => {
    const { phone, pet, kid } = await holder({ baya: 3 });

    const batch = await batchOf(phone, (one) => takeCare(one, pet.id, 'feed'));

    expect(batch.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'versionIs',
      'usageBelow',
    ]);
    expect(batch.statements.map(({ sql }) => tableOf(sql))).toEqual([
      'carogotchis',
      'daily_usage',
      'command_receipts',
    ]);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 3, version: 1 });
    expect(await facts()).toHaveLength(1);
  });
});
