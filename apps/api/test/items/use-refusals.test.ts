/**
 * «Refusals» of CONTRACTS-4.2.md: each row, and that it goes before the next ones. None spends,
 * gives, leaves a fact or a receipt, or counts for the limit. A retired item is in
 * `use-retired-item.test.ts` and the collisions in `use-races.test.ts`.
 */
import { items } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { everything, expectStateChanged, kidAtHome, success, usageOf } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import {
  type CarogotchiSeed,
  DAILY_MAX,
  newCommandId,
  seedBaby,
  seedCarogotchi,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { expectEnvelope } from '../support/envelope';
import { seedRoles, signInAs } from '../support/families';
import { snapshot } from '../support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { retiredByAdmin } from '../support/retirement';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID } from '../support/world';
import { giveStacks, HUNGRY, holder, stackOf } from './setup';

beforeEach(resetDatabase);

const IDS = items.map(({ id }) => id);
const ACTION_OF = { food: 'feed', toy: 'play', medicine: 'heal' } as const;
/** Three units of each one, so that only what the test is about can refuse. */
const PLENTY = Object.fromEntries(IDS.map((id) => [id, 3]));

const SICK = { food: 0, wellbeing: 'sick' } as const;
const SAD = { wellbeing: 'sad', sad_since: TEST_NOW } as const;

/** Whatever `check` says of the answer, the game is as it was. */
async function unchanged(send: () => Promise<Response>, check: (r: Response) => Promise<unknown>) {
  const before = await everything();
  await check(await send());
  expect(await everything()).toEqual(before);
}

const invalid = (field: string) => (response: Response) => expectInvalid(response, [field]);
const reads = (reason: string) => (response: Response) => expectStateChanged(response, reason);
const answers = (status: number, code: string) => (response: Response) =>
  expectEnvelope(response, status, code);

describe('1: the shape of the request', () => {
  it.each([
    ['null', null],
    ['empty', ''],
    ['a number', 5],
    ['a list', ['baya']],
    ['an object', { id: 'baya' }],
    ['with a capital letter', 'Baya'],
    ['with a space', 'baya '],
    ['that starts with a figure', '1baya'],
    ['of 33 characters', 'a'.repeat(33)],
  ])('E04-REQ-30: an `itemId` %s is validation_failed', async (_name, itemId) => {
    const { use } = await holder(PLENTY);

    await unchanged(() => use('feed', itemId), invalid('itemId'));
  });

  it.each([
    ['a quantity', { quantity: 1 }],
    ['an effect', { effect: { food: 7200 } }],
    ['a kind', { kind: 'food' }],
    ['a Member', { memberId: AN_UNKNOWN_ID }],
    ['two items', { itemIds: ['baya', 'sopa'] }],
  ])('E04-REQ-30: with %s too, it is validation_failed', async (_name, extra) => {
    const { phone, pet } = await holder(PLENTY);
    const body = { commandId: newCommandId(), action: 'feed', itemId: 'baya', ...extra };

    await unchanged(
      () => phone.post(`/api/carogotchis/${pet.id}/care`, body),
      answers(422, 'validation_failed'),
    );
  });

  it('E04-REQ-30: goes before the session', async () => {
    const { pet } = await holder(PLENTY);

    await unchanged(() => takeCareWith(newBrowser(), pet.id, 'feed', null), invalid('itemId'));
  });
});

describe('2: who may', () => {
  /** Everybody has a hungry baby and three of each item. */
  async function setUp() {
    const world = await seedRoles();
    const pets = new Map<string, string>();
    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const { id } = world[who];
      pets.set(who, (await seedBaby(id, HUNGRY)).id);
      await giveStacks(id, PLENTY);
    }
    const phoneOf = async (who: 'kid' | 'tutor' | 'admin' | 'other' | 'otherTutor') => {
      const phone = newBrowser();
      const mine = world[who].family_id === world.familyA.id;
      await signInAs(phone, world[who], (mine ? world.codeA : world.codeB).id);
      return phone;
    };
    const petOf = (who: string) => String(pets.get(who));
    return { world, phoneOf, petOf };
  }

  it.each(['tutor', 'admin', 'other', 'otherTutor'] as const)(
    'E04-REQ-38 (INV-7): %s cannot use an item on the Carogotchi of the kid',
    async (who) => {
      const { phoneOf, petOf } = await setUp();
      const phone = await phoneOf(who);

      await unchanged(
        () => takeCareWith(phone, petOf('kid'), 'feed', 'baya'),
        answers(403, 'forbidden'),
      );

      // Control: on their own they can.
      await success(await takeCareWith(phone, petOf(who), 'feed', 'baya'));
    },
  );

  it('E04-REQ-38: on that of another it is forbidden before anything about the item', async () => {
    const { phoneOf, petOf, world } = await setUp();
    const phone = await phoneOf('kid');
    await seedUsage(world.kid.id, DAILY_MAX);

    for (const [action, itemId] of [
      ['feed', 'nada'],
      ['feed', 'pelota'],
      ['warm', 'baya'],
      ['heal', 'tirita'],
    ] as const) {
      await unchanged(
        () => takeCareWith(phone, petOf('other'), action, itemId),
        answers(403, 'forbidden'),
      );
    }
  });

  it('E04-REQ-38: nor with a `commandId` that its owner has already used', async () => {
    const { phoneOf, petOf } = await setUp();
    const commandId = newCommandId();
    await success(
      await takeCareWith(await phoneOf('kid'), petOf('kid'), 'feed', 'baya', commandId),
    );
    const phone = await phoneOf('tutor');

    await unchanged(
      () => takeCareWith(phone, petOf('kid'), 'feed', 'baya', commandId),
      answers(403, 'forbidden'),
    );
  });

  it('E04-REQ-38 (INV-1): without a session it is unauthenticated', async () => {
    const { petOf } = await setUp();
    const before = await snapshot();

    await expectEnvelope(
      await takeCareWith(newBrowser(), petOf('kid'), 'feed', 'baya'),
      401,
      'unauthenticated',
    );

    expect(await snapshot()).toEqual(before);
  });

  it('E04-REQ-38: with a temporary PIN it is forbidden, also on their own', async () => {
    const world = await seedRoles();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const pet = await seedBaby(fresh.id, HUNGRY);
    await seedStack(fresh.id, 'baya', 1);
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);

    await unchanged(() => takeCareWith(phone, pet.id, 'feed', 'baya'), answers(403, 'forbidden'));
  });

  it('E04-REQ-38: one that does not exist, or of somebody retired, is not_found', async () => {
    const { world, phoneOf, petOf } = await setUp();
    const phone = await phoneOf('kid');
    await retiredByAdmin(world, world.other.id);

    for (const id of [AN_UNKNOWN_ID, petOf('other')]) {
      for (const itemId of ['baya', 'nada']) {
        await unchanged(() => takeCareWith(phone, id, 'feed', itemId), answers(404, 'not_found'));
      }
    }
  });

  it('E04-REQ-38: the owner who has been retired is unauthenticated, and keeps the items', async () => {
    const { world, phoneOf, petOf } = await setUp();
    const phone = await phoneOf('kid');
    await retiredByAdmin(world, world.kid.id);

    await unchanged(
      () => takeCareWith(phone, petOf('kid'), 'feed', 'baya'),
      answers(401, 'unauthenticated'),
    );

    expect(await stackOf(world.kid.id, 'baya')).toEqual({ quantity: 3, version: 1 });
  });
});

describe('3: a `commandId` already used', () => {
  it.each<[string, string | undefined, string | undefined]>([
    ['another item', 'baya', 'sopa'],
    ['no item', 'baya', undefined],
    ['an item, when it had none', undefined, 'baya'],
    ['an item that does not exist', 'baya', 'nada'],
    ['an item of another kind', 'baya', 'pelota'],
    ['an item of which there is none', undefined, 'galleta'],
  ])('E04-REQ-43: with %s, it is validation_failed by `commandId`', async (_name, one, two) => {
    const { phone, pet } = await holder({ ...PLENTY, galleta: 0 });
    const commandId = newCommandId();
    const send = (itemId: string | undefined) =>
      itemId === undefined
        ? takeCare(phone, pet.id, 'feed', commandId)
        : takeCareWith(phone, pet.id, 'feed', itemId, commandId);
    await success(await send(one));

    await unchanged(() => send(two), invalid('commandId'));
  });

  it('E04-REQ-43: one that was refused can be used again, also with another item', async () => {
    const { use, kid } = await holder({ sopa: 1 });
    const commandId = newCommandId();
    await expectStateChanged(await use('feed', 'baya', commandId), 'no_item');

    await success(await use('feed', 'sopa', commandId));

    expect(await stackOf(kid.id, 'sopa')).toEqual({ quantity: 0, version: 2 });
  });
});

describe('4: an item that is not for that care', () => {
  const wrong = items.flatMap(({ id, kind }) =>
    ['warm', 'feed', 'clean', 'play', 'sleep', 'wake', 'heal']
      .filter((action) => action !== ACTION_OF[kind])
      .map((action) => [id, action] as const),
  );

  it.each(['feed', 'play', 'heal', 'warm', 'clean', 'sleep', 'wake'])(
    'E04-REQ-31: one that does not exist, with `%s`, is validation_failed by `itemId`',
    async (action) => {
      const { use, kid } = await holder({});
      // What a person might have from a content that is no longer there.
      await seedStack(kid.id, 'antiguo', 2);

      for (const itemId of ['nada', 'antiguo', 'a'.repeat(32), 'constructor']) {
        await unchanged(() => use(action, itemId), invalid('itemId'));
      }
    },
  );

  it('E04-REQ-31 (D-E04-30): one of another kind is validation_failed, and never `wrong_item`', async () => {
    const { use } = await holder(PLENTY);

    for (const [itemId, action] of wrong) {
      await unchanged(() => use(action, itemId), invalid('itemId'));
    }
  });

  it.each<[string, CarogotchiSeed, string, string]>([
    ['asleep', { asleep: 1 }, 'feed', 'pelota'],
    ['sick', SICK, 'play', 'baya'],
    ['well', {}, 'heal', 'baya'],
    ['with the meter full', { food: 7200 }, 'feed', 'tirita'],
    ['tired', { energy: 0 }, 'play', 'tirita'],
    ['born, with `warm`', {}, 'warm', 'baya'],
  ])(
    'E04-REQ-31: goes before the reason of one that is %s',
    async (...[, seed, action, itemId]) => {
      const { use } = await holder(PLENTY, seed);

      await unchanged(() => use(action, itemId), invalid('itemId'));
    },
  );

  it('E04-REQ-31: goes before `no_item`, before `egg` and before the limit of the day', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    await seedUsage(kid.id, DAILY_MAX);

    // `warm` is what an egg takes: with an item it is still not for it.
    for (const [action, itemId] of [
      ['warm', 'baya'],
      ['feed', 'pelota'],
      ['heal', 'nada'],
    ] as const) {
      await unchanged(() => takeCareWith(phone, egg.id, action, itemId), invalid('itemId'));
    }
  });
});

describe('5: none left', () => {
  it.each<[string, (kidId: string, otherId: string) => Promise<unknown>]>([
    ['never had it', async () => {}],
    ['has used them up', (kid) => seedStack(kid, 'baya', 0)],
    ['has others', (kid) => seedStack(kid, 'sopa', 5)],
    ['is not the one who has it', (_, other) => seedStack(other, 'baya', 5)],
  ])('E04-REQ-42: a Member who %s reads no_item', async (_name, seed) => {
    const { use, kid, world } = await holder({});
    await seed(kid.id, world.other.id);

    await unchanged(() => use('feed', 'baya'), reads('no_item'));
  });

  it.each<[string, CarogotchiSeed, string, string]>([
    ['asleep', { asleep: 1 }, 'feed', 'baya'],
    ['the meter full', { food: 7200 }, 'feed', 'galleta'],
    ['sick', SICK, 'play', 'peonza'],
    ['not_sick', {}, 'heal', 'jarabe'],
    ['too_tired', { energy: 1500 }, 'play', 'pelota'],
  ])('E04-REQ-42: goes before the reason of the game, %s', async (...args) => {
    const [, seed, action, itemId] = args;
    const { use } = await holder({}, seed);

    await unchanged(() => use(action, itemId), reads('no_item'));
  });

  it('E04-REQ-42: goes before `egg`, and with one the reason is `egg`', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);

    await unchanged(() => takeCareWith(phone, egg.id, 'feed', 'baya'), reads('no_item'));
    await seedStack(kid.id, 'baya', 1);
    await unchanged(() => takeCareWith(phone, egg.id, 'feed', 'baya'), reads('egg'));
  });

  it('E04-REQ-42: goes before the limit of the day', async () => {
    const { use, kid } = await holder({});
    await seedUsage(kid.id, DAILY_MAX);

    await unchanged(() => use('feed', 'baya'), reads('no_item'));
  });

  it('E04-REQ-42: also when that care would win one: the unit has to be there before', async () => {
    const { use, phone, pet, kid } = await holder({});
    await forgetItemGrants(kid.id);

    // The seed of the test gives a `baya` with the first care.
    await unchanged(() => use('feed', 'baya'), reads('no_item'));

    await success(await takeCare(phone, pet.id, 'feed'));
    expect(await stackOf(kid.id, 'baya')).toEqual({ quantity: 1, version: 1 });
  });
});

describe('6: a reason of the game', () => {
  const FOOD = ['baya', 'galleta', 'sopa'];
  const TOYS = ['pelota', 'peonza', 'cometa'];
  const MEDICINES = ['tirita', 'jarabe', 'infusion'];

  it.each<[string, CarogotchiSeed, string, readonly string[], string]>([
    ['asleep', { asleep: 1 }, 'feed', FOOD, 'asleep'],
    ['asleep', { asleep: 1 }, 'play', TOYS, 'asleep'],
    ['sick', { ...SICK, energy: 7200 }, 'play', TOYS, 'sick'],
    ['well', {}, 'heal', MEDICINES, 'not_sick'],
    ['sad', { ...SAD, food: 0 }, 'heal', MEDICINES, 'not_sick'],
    [
      'full, with happiness low',
      { ...SAD, food: 5761, happiness: 1000 },
      'feed',
      FOOD,
      'not_needed',
    ],
    ['happy', { happiness: 5761 }, 'play', TOYS, 'not_needed'],
    ['tired', { energy: 1500 }, 'play', TOYS, 'too_tired'],
    ['almost rested', { energy: 2160 }, 'play', TOYS, 'too_tired'],
  ])(
    'E04-REQ-32, E04-REQ-35, E04-REQ-37: one that is %s: `%s` is refused and spends nothing',
    async (...[, seed, action, ids, reason]) => {
      const { use, phone, pet } = await holder(PLENTY, seed);

      for (const itemId of ids) await unchanged(() => use(action, itemId), reads(reason));

      // The basic care answers the same: the item changes nothing of when it can be done.
      await unchanged(() => takeCare(phone, pet.id, action), reads(reason));
    },
  );

  it('E04-REQ-37: goes before the limit of the day', async () => {
    const { use, kid } = await holder(PLENTY, { food: 7200 });
    await seedUsage(kid.id, DAILY_MAX);

    await unchanged(() => use('feed', 'baya'), reads('not_needed'));
  });

  it('E04-REQ-37: spends no key either: the item of the day is there for the next care', async () => {
    const { use, phone, pet, kid } = await holder({ baya: 1 }, { food: 7200 });
    await forgetItemGrants(kid.id);

    await unchanged(() => use('feed', 'baya'), reads('not_needed'));

    const { body } = await success(await takeCare(phone, pet.id, 'clean'));
    expect(body.granted).toEqual([{ kind: 'item', itemId: 'baya' }]);
  });
});

describe('7: the limit of the day (D-E04-31)', () => {
  const CASES: readonly [string, string, CarogotchiSeed][] = [
    ['feed', 'baya', {}],
    ['play', 'pelota', {}],
    ['heal', 'tirita', SICK],
  ];

  it.each(CASES)(
    'E04-REQ-37: the 401st, `%s` with `%s`, is refused and spends nothing',
    async (action, itemId, seed) => {
      const { use, kid } = await holder(PLENTY, seed);
      await forgetItemGrants(kid.id);
      await seedUsage(kid.id, DAILY_MAX);

      await unchanged(() => use(action, itemId), answers(409, 'daily_limit_reached'));
    },
  );

  it.each(CASES)(
    'E04-REQ-37: the 400th, `%s` with `%s`, is one use, and the next one is refused',
    async (action, itemId, seed) => {
      const { use, phone, pet, kid } = await holder(PLENTY, seed);
      await seedUsage(kid.id, DAILY_MAX - 1);

      await success(await use(action, itemId));

      expect((await usageOf(kid.id)).map(({ count }) => count)).toEqual([DAILY_MAX]);
      expect(await stackOf(kid.id, itemId)).toEqual({ quantity: 2, version: 2 });
      await unchanged(() => takeCare(phone, pet.id, 'clean'), answers(409, 'daily_limit_reached'));
    },
  );
});

describe('a Member with two phones', () => {
  it('E04-REQ-42: what one has spent, the other reads as no_item', async () => {
    const { use, world, kid, pet } = await holder({ baya: 1 });
    const second: Browser = newBrowser();
    await signInAs(second, kid, world.codeA.id);
    await success(await use('feed', 'baya'));

    await unchanged(() => takeCareWith(second, pet.id, 'feed', 'baya'), reads('no_item'));
  });
});
