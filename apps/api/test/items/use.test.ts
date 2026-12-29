/** A care with an item: its effect, what it spends and what it leaves behind (story 4.2). */
import { items } from '@caromagotchi/content/data';
import { careResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sameBrowser } from '../support/admin';
import { answer, everything, factTypes, stored, success, usageOf } from '../support/adoption';
import { MINUTE, NEGLECT } from '../support/care';
import {
  type CarogotchiSeed,
  EMPTY,
  facts,
  newCommandId,
  seedBaby,
  seedGrownBaby,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rows } from '../support/inspect';
import { forgetItemGrants, listItems, stacksOf, takeCareWith } from '../support/items';
import { clanDay, createD1Store, LOG_KEYS, type Store } from '../support/seams';
import { DAY } from '../support/world';
import { grantedIn, HUNGRY, holder, refusing, stackOf, won } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const SICK = { ...EMPTY, wellbeing: 'sick' } as const;

/** From `HUNGRY`, 2000/2000/2000/3000, or from a sick one with 0 in all four. */
const NINE: readonly [string, string, CarogotchiSeed, [number, number, number, number]][] = [
  ['baya', 'feed', {}, [6320, 2000, 2000, 3000]],
  ['galleta', 'feed', {}, [4880, 2000, 3440, 3000]],
  ['sopa', 'feed', {}, [7200, 2000, 2000, 3000]],
  ['pelota', 'play', {}, [2000, 2000, 6320, 2280]],
  ['peonza', 'play', {}, [2000, 2000, 4880, 3000]],
  ['cometa', 'play', {}, [2000, 2000, 7200, 2280]],
  ['tirita', 'heal', SICK, [4320, 4320, 4320, 4320]],
  ['jarabe', 'heal', SICK, [5760, 5760, 5760, 5760]],
  ['infusion', 'heal', SICK, [7200, 7200, 7200, 7200]],
];

const statsOf = ([food, hygiene, happiness, energy]: readonly number[]) => ({
  food,
  hygiene,
  happiness,
  energy,
});

describe('each of the nine', () => {
  it('the table has those of the content', () => {
    expect(items.map(({ id }) => id)).toEqual(NINE.map(([id]) => id));
  });

  it.each(NINE)(
    'E04-REQ-33, E04-REQ-34, E04-REQ-36, E04-REQ-39, E04-REQ-41: `%s` with `%s`, as answered and as saved',
    async (itemId, action, seed, after) => {
      const { use, pet, kid } = await holder({ [itemId]: 2 }, seed);

      const { body } = await success(await use(action, itemId));

      const expected = { ...statsOf(after), wellbeing: 'well' };
      expect(await stored(pet.id)).toMatchObject({ ...expected, version: 2 });
      const { carogotchi } = careResponseSchema.parse(body);
      expect(carogotchi).toMatchObject({ stats: statsOf(after), wellbeing: 'well', version: 2 });
      expect(await stackOf(kid.id, itemId)).toEqual({ quantity: 1, version: 2 });
      expect((await facts()).map(({ payload }) => payload)).toEqual([
        { action, itemId },
        ...(action === 'heal' ? [{ by: 'owner' }] : []),
        { itemId, action },
      ]);
    },
  );
});

describe('the answer', () => {
  it('E04-REQ-41 (D-E04-33): has the keys of every care: nothing spent and nothing left in it', async () => {
    const { use } = await holder({ baya: 7 });

    const { body } = await success(await use('feed', 'baya'));

    expect(Object.keys(body).sort()).toEqual(
      ['carogotchi', 'granted', 'serverNow', 'transitions'].sort(),
    );
    expect(body.granted).toEqual([]);
    expect(JSON.stringify(body)).not.toMatch(/itemId|quantity|baya/);
  });

  it('E04-REQ-36: a medicine that heals says it recovered', async () => {
    const { use } = await holder({ jarabe: 1 }, SICK);

    const { body } = await success(await use('heal', 'jarabe'));

    expect(body.transitions).toEqual([
      { type: 'carogotchi.recovered', occurredAt: TEST_NOW, by: 'owner' },
    ]);
  });
});

describe('the stack', () => {
  it('E04-REQ-39: one unit less and one version more, and no other stack changes', async () => {
    const { use, kid, world } = await holder({ baya: 5, sopa: 5 }, SICK);
    await testEnv.DB.prepare(
      "INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES (?, 'baya', 4, 9)",
    )
      .bind(world.other.id)
      .run();

    await success(await use('feed', 'baya'));
    await success(await use('feed', 'sopa'));

    expect(await stacksOf(kid.id)).toMatchObject([
      { item_id: 'baya', quantity: 4, version: 2 },
      { item_id: 'sopa', quantity: 4, version: 2 },
    ]);
    expect(await stackOf(world.other.id, 'baya')).toEqual({ quantity: 4, version: 9 });
  });

  it('E04-REQ-39: the last one leaves the row with 0, which is not listed, and a win adds to it', async () => {
    const { use, phone, pet, kid } = await holder({ baya: 1, sopa: 1 });

    await success(await use('feed', 'baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    expect((await success(await listItems(phone))).body.items).toEqual([
      { itemId: 'sopa', quantity: 1 },
    ]);

    await forgetItemGrants(kid.id);
    expect(await grantedIn(await takeCare(phone, pet.id, 'clean'))).toEqual(won('baya'));
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 3 });
    expect(await stacksOf(kid.id)).toHaveLength(2);
  });

  it('E04-REQ-39: it is of the Member, and not of the Carogotchi: any of theirs can have it', async () => {
    const { use, phone, kid } = await holder({ baya: 2 });
    const second = await seedBaby(kid.id, HUNGRY);

    await success(await use('feed', 'baya'));
    await success(await takeCareWith(phone, second.id, 'feed', 'baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 3 });
  });
});

describe('the facts', () => {
  const columns = async () => (await facts()) as unknown as Record<string, unknown>[];

  it('E04-REQ-41: `item.used` has the Member as author and owner, and no origin', async () => {
    const { use, kid, pet } = await holder({ pelota: 1 });

    await success(await use('play', 'pelota'));

    const common = {
      seq: expect.any(Number),
      id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-/),
      actor_member_id: kid.id,
      actor_family_id: kid.family_id,
      carogotchi_id: pet.id,
      other_carogotchi_id: null,
      owner_member_id: kid.id,
      owner_family_id: kid.family_id,
      origin: null,
      clan_day: clanDay(TEST_NOW),
      occurred_at: TEST_NOW,
      recorded_at: TEST_NOW,
    };
    expect(await columns()).toEqual([
      { ...common, type: 'care.performed', payload: { action: 'play', itemId: 'pelota' } },
      { ...common, type: 'item.used', payload: { itemId: 'pelota', action: 'play' } },
    ]);
  });

  it('E04-REQ-41 (D-E04-38): pending transitions, the care, those of the action, the use and the wins', async () => {
    const { kid, phone } = await holder({ jarabe: 1 });
    // 3360 minutes alone make a full one sad and then sick.
    const from = TEST_NOW - 3360 * MINUTE;
    const pet = await seedBaby(kid.id, { last_updated_at: from });
    await forgetItemGrants(kid.id);

    const { body } = await success(await takeCareWith(phone, pet.id, 'heal', 'jarabe'));

    expect(await factTypes()).toEqual([
      'carogotchi.became_sad',
      'carogotchi.became_sick',
      'care.performed',
      'carogotchi.recovered',
      'item.used',
      'item.granted',
    ]);
    expect(body.transitions).toEqual([
      NEGLECT.sad(from),
      NEGLECT.sick(from),
      { type: 'carogotchi.recovered', occurredAt: TEST_NOW, by: 'owner' },
    ]);
  });

  it('E04-REQ-41: with a clock behind what is stored, it is of the later instant', async () => {
    const ahead = TEST_NOW + 13 * 60 * MINUTE;
    const { use } = await holder({ baya: 1 }, { last_updated_at: ahead });

    await success(await use('feed', 'baya'));

    expect(clanDay(ahead), 'control: another day').not.toBe(clanDay(TEST_NOW));
    for (const fact of await columns()) {
      expect(fact, String(fact.type)).toMatchObject({
        occurred_at: ahead,
        recorded_at: TEST_NOW,
        clan_day: clanDay(ahead),
      });
    }
  });

  it('E04-REQ-41: a care without an item has no `itemId` in its fact, and leaves no `item.used`', async () => {
    const { send } = await holder({ baya: 1 });

    await success(await send('feed'));

    expect((await facts()).map(({ payload }) => payload)).toStrictEqual([{ action: 'feed' }]);
  });
});

describe('it is a care like any other (D-E04-31)', () => {
  it('E04-REQ-39: one use of the day and one receipt', async () => {
    const { use, kid } = await holder({ baya: 1 });
    await forgetItemGrants(kid.id);

    await success(await use('feed', 'baya'));

    expect((await usageOf(kid.id)).map(({ count }) => count)).toEqual([1]);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E04-REQ-39: it applies to what the time has left, as the basic one', async () => {
    const { use, phone, pet, kid } = await holder({ baya: 1 });
    const twin = await seedBaby(kid.id, HUNGRY);
    phone.app.clock.advance(100 * MINUTE);

    await success(await use('feed', 'baya'));
    await success(await takeCare(phone, twin.id, 'feed'));

    const [one, other] = [await stored(pet.id), await stored(twin.id)];
    expect(Number(one.food) - Number(other.food)).toBe(4320 - 2880);
    expect(one.last_updated_at).toBe(TEST_NOW + 100 * MINUTE);
    expect(Number(one.hygiene)).toBeLessThan(2000);
    expect(one.hygiene).toBe(other.hygiene);
  });

  it('E04-REQ-39: with one `baya` it can win a `baya`: quantity 1 and two versions more', async () => {
    const { use, kid } = await holder({ baya: 1 });
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await use('feed', 'baya'))).toEqual(won('baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 3 });
    expect(await factTypes()).toEqual(['care.performed', 'item.used', 'item.granted']);
  });

  it('E04-REQ-39: the first play of the day with a toy wins both items, in their order', async () => {
    const { use, kid } = await holder({ peonza: 1 });
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await use('play', 'peonza'))).toEqual(won('baya', 'pelota'));

    expect(await factTypes()).toEqual([
      'care.performed',
      'item.used',
      'item.granted',
      'item.granted',
    ]);
    expect((await facts()).slice(2).map(({ payload }) => payload)).toEqual([
      { itemId: 'baya', reason: 'care_day' },
      { itemId: 'pelota', reason: 'play_day' },
    ]);
    expect(await stackOf(kid.id, 'peonza')).toEqual({ quantity: 0, version: 2 });
  });

  it('E04-REQ-32: an adult can be given an item too', async () => {
    const { phone, kid } = await holder({ sopa: 1 });
    const adult = await seedGrownBaby(kid.id, { ...HUNGRY, stage: 'adult', evolved_at: TEST_NOW });

    await success(await takeCareWith(phone, adult.id, 'feed', 'sopa'));

    expect(await stored(adult.id)).toMatchObject({ food: 7200, stage: 'adult' });
  });
});

describe('the same command again', () => {
  it('E04-REQ-43: answers the same and spends one, also with none left and on another day', async () => {
    const { use, phone, kid } = await holder({ baya: 1 });
    await forgetItemGrants(kid.id);
    phone.app.seed.value = 40;
    const commandId = newCommandId();
    const first = await success(await use('feed', 'baya', commandId));
    expect(first.body.granted).toEqual(won('galleta'));
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    const before = await everything();
    phone.app.seed.value = 85;

    expect(await answer(await use('feed', 'baya', commandId))).toEqual(first);
    phone.app.clock.advance(DAY);
    expect(await answer(await use('feed', 'baya', commandId))).toEqual(first);

    expect(await everything()).toEqual(before);
    expect((await factTypes()).filter((type) => type === 'item.used')).toHaveLength(1);
  });

  it('E04-REQ-43: another command spends another unit', async () => {
    const { use, kid } = await holder({ baya: 2 }, { food: 0, wellbeing: 'sick' });

    await success(await use('feed', 'baya'));
    await success(await use('feed', 'baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 3 });
  });
});

describe('all or nothing', () => {
  it.each([
    ['carogotchis', 'UPDATE'],
    ['item_stacks', 'UPDATE'],
    ['item_stacks', 'INSERT'],
    ['grants', 'INSERT'],
    ['daily_usage', 'INSERT'],
    ['activity', 'INSERT'],
    ['command_receipts', 'INSERT'],
  ] as const)(
    'E04-REQ-37, E04-REQ-39: if `%s` takes no %s, nothing of the use is saved',
    async (table, event) => {
      const { use, kid } = await holder({ peonza: 1 });
      await forgetItemGrants(kid.id);
      const before = await everything();

      await refusing(
        table,
        async () => {
          expect((await use('play', 'peonza')).status).toBeGreaterThanOrEqual(400);
        },
        event,
      );

      expect(await everything()).toEqual(before);
      // Control: without the trigger it is accepted.
      await success(await use('play', 'peonza'));
    },
  );
});

describe('what it reads (AD-65)', () => {
  /** The queries of a command, by the table that each one reads. */
  function counting(real: Store = createD1Store(testEnv.DB)) {
    const queries: string[] = [];
    const store: Store = {
      ping: () => real.ping(),
      query: ((...args: Parameters<Store['query']>) => {
        queries.push(args[0]);
        return real.query(...args);
      }) as Store['query'],
      commitBatch: (batch) => real.commitBatch(batch),
    };
    return { store, queries };
  }

  it('E04-REQ-39: one query more than the same care without an item, which reads no stack', async () => {
    const { phone, pet } = await holder({ baya: 1 });
    const [plain, spending] = [counting(), counting()];
    const on = ({ store }: { store: Store }) =>
      sameBrowser(phone, { store, clock: phone.app.clock, seed: phone.app.seed });

    await success(await takeCareWith(on(spending), pet.id, 'feed', 'baya'));
    await testEnv.DB.prepare('UPDATE carogotchis SET food = 2000').run();
    await success(await takeCare(on(plain), pet.id, 'feed'));

    expect(plain.queries.filter((sql) => /item_stacks/.test(sql))).toEqual([]);
    expect(spending.queries.filter((sql) => /item_stacks/.test(sql))).toHaveLength(1);
    expect(spending.queries.length - plain.queries.length).toBeLessThanOrEqual(1);
  });
});

describe('the log', () => {
  it('E04-REQ-41 (AD-64): of a use, and of a refused one, holds the five fields and no item', async () => {
    const { use, kid, pet } = await holder({ baya: 1 });
    const logs = captureConsole();
    const commandId = newCommandId();

    const statuses = [
      (await use('feed', 'baya', commandId)).status,
      (await use('feed', 'baya')).status,
      (await use('feed', 'pelota')).status,
      (await use('feed', 'Nada')).status,
    ];

    expect(statuses).toEqual([200, 409, 422, 422]);
    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records.length).toBeGreaterThanOrEqual(statuses.length);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    const secrets = ['itemId', 'no_item', 'Nada', commandId, kid.id, pet.id];
    for (const secret of [...secrets, ...items.map(({ id }) => id)]) {
      expect(logs.text()).not.toContain(secret);
    }
  });
});
