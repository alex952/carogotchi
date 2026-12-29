/**
 * «Two commands at once» of CONTRACTS-4.2.md. `overtaken` places another command between the read of
 * one and its batch; `Promise.all` sends two at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import {
  answer,
  everything,
  expectStateChanged,
  factTypes,
  gameRows,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import {
  type CarogotchiSeed,
  DAILY_MAX,
  evolve,
  newCommandId,
  seedBaby,
  seedGrownBaby,
  seedItemGrants,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows, update } from '../support/inspect';
import { forgetItemGrants, takeCareWith } from '../support/items';
import { retiredByAdmin } from '../support/retirement';
import { createD1Store, type Store } from '../support/seams';
import { hookedStore } from '../support/store-hooks';
import {
  another,
  careKey,
  grantedIn,
  HUNGRY,
  holder,
  itemFacts,
  keysOf,
  overtaken,
  stackOf,
  won,
} from './setup';

beforeEach(resetDatabase);

/** The kid with two babies that can be cared for, those items and the wins of the day already had. */
async function twoBabies(quantities: Record<string, number>, seed: CarogotchiSeed = {}) {
  const context = await holder(quantities, seed);
  const second = await seedBaby(context.kid.id, { ...HUNGRY, ...seed });
  return { ...context, second };
}

const setStack = (memberId: string, itemId: string, quantity: number) =>
  testEnv.DB.prepare('UPDATE item_stacks SET quantity = ? WHERE member_id = ? AND item_id = ?')
    .bind(quantity, memberId, itemId)
    .run();

const statuses = (responses: readonly Response[]) => responses.map(({ status }) => status).sort();
const usesTold = async () => (await factTypes()).filter((type) => type === 'item.used').length;

describe('the last unit', () => {
  it('E04-REQ-42, E04-REQ-54: at once on two Carogotchis: one is applied and the other is no_item', async () => {
    const { phone, pet, second, kid } = await twoBabies({ baya: 1 });

    const answers = await Promise.all([
      takeCareWith(phone, pet.id, 'feed', 'baya'),
      takeCareWith(another(phone), second.id, 'feed', 'baya'),
    ]);

    expect(statuses(answers)).toEqual([200, 409]);
    await expectStateChanged(answers.find(({ status }) => status === 409) as Response, 'no_item');
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    expect(await usesTold()).toBe(1);
    const foods = [(await stored(pet.id)).food, (await stored(second.id)).food];
    expect(foods.map(Number).sort((a, b) => a - b)).toEqual([2000, 6320]);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E04-REQ-42, E04-REQ-54: at once on the same one, from two devices', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });

    const answers = await Promise.all([
      takeCareWith(phone, pet.id, 'feed', 'baya'),
      takeCareWith(another(phone), pet.id, 'feed', 'baya'),
    ]);

    expect(statuses(answers)).toEqual([200, 409]);
    await expectStateChanged(answers.find(({ status }) => status === 409) as Response, 'no_item');
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    expect(await stored(pet.id)).toMatchObject({ food: 6320, version: 2 });
    expect(await usesTold()).toBe(1);
  });

  it.each(['the same Carogotchi', 'another one'])(
    'E04-REQ-42, E04-REQ-54: spent on %s before the batch: no_item, and the guard never shows',
    async (where) => {
      const { phone, pet, second, kid } = await twoBabies({ baya: 1 });
      const target = where === 'another one' ? second : pet;
      let after: unknown;
      const slow = overtaken(phone, async () => {
        await success(await takeCareWith(another(phone), target.id, 'feed', 'baya'));
        after = await gameRows();
      });

      // On the same one, that care has also filled the meter: `no_item` goes before `not_needed`.
      await expectStateChanged(await takeCareWith(slow.phone, pet.id, 'feed', 'baya'), 'no_item');

      expect(slow.guardedBatches(), 'the second attempt sees that there are none').toBe(1);
      expect(after).toBeDefined();
      expect(await gameRows()).toEqual(after);
      expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
      expect(await usesTold()).toBe(1);
    },
  );

  it('E04-REQ-39: five at once of three units spend three, and never one more', async () => {
    const { phone, kid } = await holder({ baya: 3 });
    const pets = [];
    for (let made = 0; made < 5; made += 1) pets.push(await seedBaby(kid.id, HUNGRY));

    const answers = await Promise.all(
      pets.map(({ id }) => takeCareWith(another(phone), id, 'feed', 'baya')),
    );

    const done = answers.filter(({ status }) => status === 200).length;
    expect(done).toBeGreaterThan(0);
    expect(done).toBeLessThanOrEqual(3);
    // A loser reads `no_item`, or `conflict` if it has lost three times.
    for (const { status } of answers) expect([200, 409]).toContain(status);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 3 - done, version: 1 + done });
    expect(await usesTold()).toBe(done);
  });
});

describe('one of several units', () => {
  it('E04-REQ-39, E04-REQ-54: spent on another Carogotchi: both are applied', async () => {
    const { phone, pet, second, kid } = await twoBabies({ baya: 3 });
    const slow = overtaken(phone, () => takeCareWith(another(phone), second.id, 'feed', 'baya'));

    await success(await takeCareWith(slow.phone, pet.id, 'feed', 'baya'));

    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 3 });
    for (const { id } of [pet, second]) expect(await stored(id)).toMatchObject({ food: 6320 });
    expect(await usesTold()).toBe(2);
    expect((await usageOf(kid.id))[0]?.count).toBe(2);
  });

  it('E04-REQ-39: spent on the same one, which still has room: both are applied', async () => {
    const { phone, pet, kid } = await holder(
      { peonza: 2 },
      { happiness: 100, wellbeing: 'sad', sad_since: TEST_NOW },
    );
    const slow = overtaken(phone, () => takeCareWith(another(phone), pet.id, 'play', 'peonza'));

    await success(await takeCareWith(slow.phone, pet.id, 'play', 'peonza'));

    expect(await stored(pet.id)).toMatchObject({ happiness: 5860, energy: 3000, version: 3 });
    expect(await stackOf(kid.id, 'peonza')).toEqual({ quantity: 0, version: 3 });
  });
});

describe('a use and a win of the same item', () => {
  /** The first baby has had its wins and the second one can grow, which gives a `sopa`. */
  async function growing(quantity: number) {
    const context = await holder({ sopa: quantity });
    const grown = await seedGrownBaby(context.kid.id);
    await forgetItemGrants(context.kid.id);
    await seedItemGrants(context.kid.id, context.pet.id);
    return { ...context, grown };
  }

  it.each(['the win before the batch of the use', 'the use before the batch of the win'])(
    'E04-REQ-39, E04-REQ-54: %s: both are applied and 1 stays 1',
    async (order) => {
      const { phone, pet, grown, kid } = await growing(1);
      const use = (one: typeof phone) => takeCareWith(one, pet.id, 'feed', 'sopa');
      const win = (one: typeof phone) => evolve(one, grown.id);
      const [first, last] = order.startsWith('the win') ? [win, use] : [use, win];
      let other: Response | undefined;
      const slow = overtaken(phone, async () => {
        other = await first(another(phone));
      });

      expect((await last(slow.phone)).status).toBe(200);

      expect(other?.status).toBe(200);
      expect(await stackOf(kid.id, 'sopa')).toEqual({ quantity: 1, version: 3 });
      expect(await itemFacts()).toHaveLength(2);
      expect(await stored(pet.id)).toMatchObject({ food: 7200 });
    },
  );

  it('E04-REQ-39, E04-REQ-54: at once, no unit is lost', async () => {
    const { phone, pet, grown, kid } = await growing(1);

    const answers = await Promise.all([
      takeCareWith(phone, pet.id, 'feed', 'sopa'),
      evolve(another(phone), grown.id),
    ]);

    expect(statuses(answers)).toEqual([200, 200]);
    expect(await stackOf(kid.id, 'sopa')).toEqual({ quantity: 1, version: 3 });
  });
});

describe('another care meanwhile', () => {
  it('E04-REQ-37, E04-REQ-54: it fills the meter: not_needed, and the item is kept', async () => {
    const { phone, pet, kid } = await holder({ baya: 2 }, { food: 5000 });
    let after: unknown;
    const slow = overtaken(phone, async () => {
      await success(await takeCare(another(phone), pet.id, 'feed'));
      after = await gameRows();
    });

    await expectStateChanged(await takeCareWith(slow.phone, pet.id, 'feed', 'baya'), 'not_needed');

    expect(after).toBeDefined();
    expect(await gameRows()).toEqual(after);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 2, version: 1 });
    expect(await usesTold()).toBe(0);
  });

  it.each([
    ['heals it', 'heal', 'jarabe', 'heal', 'not_sick', { food: 0, wellbeing: 'sick' }],
    ['puts it to sleep', 'feed', 'baya', 'sleep', 'asleep', {}],
    ['tires it', 'play', 'peonza', 'play', 'too_tired', { happiness: 1500, energy: 2200 }],
  ] as const)(
    'E04-REQ-37: it %s: `%s` with `%s` is refused and spends nothing',
    async (...[, action, itemId, other, reason, seed]) => {
      const { phone, pet, kid } = await holder({ [itemId]: 1 }, seed);
      const slow = overtaken(phone, () => takeCare(another(phone), pet.id, other));

      await expectStateChanged(await takeCareWith(slow.phone, pet.id, action, itemId), reason);

      expect(await stackOf(kid.id, itemId)).toEqual({ quantity: 1, version: 1 });
      expect(await usesTold()).toBe(0);
    },
  );

  it('E04-REQ-39: it wins the item of the day: 200, with `granted` empty and one unit spent', async () => {
    const { phone, pet, second, kid } = await twoBabies({ sopa: 2 });
    await forgetItemGrants(kid.id);
    let other: unknown;
    const slow = overtaken(phone, async () => {
      other = await grantedIn(await takeCare(another(phone), second.id, 'feed'));
    });

    const response = await takeCareWith(slow.phone, pet.id, 'feed', 'sopa');

    expect(await grantedIn(response)).toEqual([]);
    expect(other).toEqual(won('baya'));
    expect(await keysOf(kid.id)).toEqual([careKey(kid.id)]);
    expect(await stackOf(kid.id, 'sopa')).toEqual({ quantity: 1, version: 2 });
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 1 });
    expect(await usesTold()).toBe(1);
  });
});

describe('the same `commandId`', () => {
  it('E04-REQ-43, E04-REQ-54: twice at once: one saved answer, one unit, one use of the day', async () => {
    const { phone, pet, kid } = await holder({ baya: 2 });
    const commandId = newCommandId();

    const [first, second] = await Promise.all([
      takeCareWith(phone, pet.id, 'feed', 'baya', commandId),
      takeCareWith(another(phone), pet.id, 'feed', 'baya', commandId),
    ]);

    const found = await success(first);
    expect(await answer(second)).toEqual(found);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 2 });
    expect(await usesTold()).toBe(1);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E04-REQ-43, E04-REQ-54: overtaken by its twin with the last unit, answers the same, not no_item', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });
    await forgetItemGrants(kid.id);
    phone.app.seed.value = 40;
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(phone, async () => {
      twin = await answer(
        await takeCareWith(another(phone, 1000), pet.id, 'feed', 'baya', commandId),
      );
    });

    const response = await answer(
      await takeCareWith(slow.phone, pet.id, 'feed', 'baya', commandId),
    );

    expect(twin?.status).toBe(200);
    expect(response).toEqual(twin);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    expect(await usesTold()).toBe(1);
  });

  it('E04-REQ-43: saved after the first look for a receipt, answers the same', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const { store } = hookedStore({
      looked: async () => {
        twin = await answer(await takeCareWith(another(phone), pet.id, 'feed', 'baya', commandId));
      },
    });
    const { clock, seed } = phone.app;
    const slow = sameBrowser(phone, { store, clock, seed });

    const response = await answer(await takeCareWith(slow, pet.id, 'feed', 'baya', commandId));

    expect(twin?.status).toBe(200);
    expect(response).toEqual(twin);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
  });
});

describe('its twin is saved before the stack is read', () => {
  it('E04-REQ-43: with the last unit, answers the same, not no_item', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });
    const commandId = newCommandId();
    const real = createD1Store(testEnv.DB);
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const store: Store = {
      ping: () => real.ping(),
      // The Carogotchi has been read by now, with the version of before.
      query: (async (...args: Parameters<Store['query']>) => {
        if (!twin && /\bFROM item_stacks\b/.test(args[0])) {
          twin = await answer(
            await takeCareWith(another(phone), pet.id, 'feed', 'baya', commandId),
          );
        }
        return real.query(...args);
      }) as Store['query'],
      commitBatch: (batch) => real.commitBatch(batch),
    };
    const { clock, seed } = phone.app;
    const slow = sameBrowser(phone, { store, clock, seed });

    const response = await answer(await takeCareWith(slow, pet.id, 'feed', 'baya', commandId));

    expect(twin?.status).toBe(200);
    expect(response).toEqual(twin);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 0, version: 2 });
    expect(await usesTold()).toBe(1);
  });
});

describe('the owner is retired', () => {
  it('E04-REQ-37: before the batch: unauthenticated, and everything stays as they left it', async () => {
    const { phone, pet, kid, world } = await holder({ baya: 2 });
    await forgetItemGrants(kid.id);
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retiredByAdmin(world, kid.id);
      before = await gameRows();
    });

    await expectEnvelope(
      await takeCareWith(slow.phone, pet.id, 'feed', 'baya'),
      401,
      'unauthenticated',
    );

    expect(before).toBeDefined();
    expect(await gameRows()).toEqual(before);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 2, version: 1 });
  });

  it('E04-REQ-37 (D-E02-27): also if the retirement leaves the Carogotchi alone', async () => {
    const { phone, pet, kid } = await holder({ baya: 2 });
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await update('members', kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });
      before = await everything();
    });

    await expectEnvelope(
      await takeCareWith(slow.phone, pet.id, 'feed', 'baya'),
      401,
      'unauthenticated',
    );

    expect(before).toBeDefined();
    expect(await everything()).toEqual(before);
  });
});

describe('the last command of the day', () => {
  it('E04-REQ-37: the use goes from 399 to 400 before the batch: nothing is spent', async () => {
    const { phone, pet, kid } = await holder({ baya: 2 });
    await forgetItemGrants(kid.id);
    await seedUsage(kid.id, DAILY_MAX - 1);
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
      before = await gameRows();
    });

    await expectEnvelope(
      await takeCareWith(slow.phone, pet.id, 'feed', 'baya'),
      409,
      'daily_limit_reached',
    );

    expect(before).toBeDefined();
    expect(await gameRows()).toEqual(before);
  });

  it('E04-REQ-37: two uses at once with room for one: one is applied, and one unit is spent', async () => {
    const { phone, pet, second, kid } = await twoBabies({ baya: 2 });
    await seedUsage(kid.id, DAILY_MAX - 1);

    const answers = await Promise.all([
      takeCareWith(phone, pet.id, 'feed', 'baya'),
      takeCareWith(another(phone), second.id, 'feed', 'baya'),
    ]);

    expect(statuses(answers)).toEqual([200, 409]);
    await expectEnvelope(
      answers.find(({ status }) => status === 409) as Response,
      409,
      'daily_limit_reached',
    );
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 2 });
    expect((await usageOf(kid.id))[0]?.count).toBe(DAILY_MAX);
  });
});

describe('three attempts that collide', () => {
  it('E04-REQ-39, E04-REQ-42: the unit is there in each read and not in each batch: conflict', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });
    await forgetItemGrants(kid.id);
    const before = await everything();
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => setStack(kid.id, 'baya', 0),
      after: () => setStack(kid.id, 'baya', 1),
    });
    const { clock, seed } = phone.app;
    const commandId = newCommandId();

    await expectEnvelope(
      await takeCareWith(
        sameBrowser(phone, { store, clock, seed }),
        pet.id,
        'feed',
        'baya',
        commandId,
      ),
      409,
      'conflict',
    );

    expect(guardedBatches()).toBe(3);
    expect(await everything()).toEqual(before);
    // «Reintentar» sends the same one, which spends one unit.
    await success(await takeCareWith(phone, pet.id, 'feed', 'baya', commandId));
    expect(await usesTold()).toBe(1);
  });

  it('E04-REQ-43 (E02): a twin saved during the third attempt: conflict, and a resend has its answer', async () => {
    const { phone, pet, kid } = await holder({ baya: 2 });
    const commandId = newCommandId();
    let batches = 0;
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: async () => {
        batches += 1;
        if (batches < 3) return setStack(kid.id, 'baya', 0);
        twin = await answer(await takeCareWith(another(phone), pet.id, 'feed', 'baya', commandId));
      },
      after: async () => {
        if (batches < 3) await setStack(kid.id, 'baya', 2);
      },
    });
    const { clock, seed } = phone.app;
    const slow = sameBrowser(phone, { store, clock, seed });

    await expectEnvelope(
      await takeCareWith(slow, pet.id, 'feed', 'baya', commandId),
      409,
      'conflict',
    );

    expect(guardedBatches()).toBe(3);
    expect(twin?.status).toBe(200);
    const before = await everything();
    expect(await answer(await takeCareWith(phone, pet.id, 'feed', 'baya', commandId))).toEqual(
      twin,
    );
    expect(await everything()).toEqual(before);
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 2 });
    expect(await usesTold()).toBe(1);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
  });

  it('E04-REQ-39: a unit that comes back before the second attempt is spent by it', async () => {
    const { phone, pet, kid } = await holder({ baya: 1 });
    const { store, guardedBatches } = hookedStore({
      before: () => setStack(kid.id, 'baya', 0),
      after: () => setStack(kid.id, 'baya', 1),
    });
    const { clock, seed } = phone.app;

    await success(
      await takeCareWith(sameBrowser(phone, { store, clock, seed }), pet.id, 'feed', 'baya'),
    );

    expect(guardedBatches()).toBe(2);
    expect(await stackOf(kid.id, 'baya')).toMatchObject({ quantity: 0 });
    expect(await stored(pet.id)).toMatchObject({ food: 6320, version: 2 });
  });
});
