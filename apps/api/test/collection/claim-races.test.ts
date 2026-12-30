/**
 * «Two commands at once» of CONTRACTS-5.2.md. `overtaken` places another command between the read of
 * one and its batch; `Promise.all` sends several at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import {
  answer,
  expectStateChanged,
  factTypes,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import {
  bringHome,
  claimEgg,
  DAILY_MAX,
  evolve,
  forgetEvolveEgg,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedResting,
  seedStreak,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows } from '../support/inspect';
import { retireMember } from '../support/retirement';
import { clanDay } from '../support/seams';
import { hookedStore } from '../support/store-hooks';
import {
  carer,
  clockOf,
  DAY,
  eggFacts,
  eggsOf,
  HOME_MAX,
  kept,
  member,
  NOW,
  overtaken,
  seedDaysInARow,
  setUp,
  streakOf,
} from './setup';

beforeEach(resetDatabase);

const TODAY = clanDay(NOW);

const atHome = async (memberId: string) =>
  (await rows('carogotchis')).filter((row) => row.member_id === memberId && row.resting === 0);

/** `ok`, or the reason or the code of the refusal. */
const outcomes = async (responses: Response[]) =>
  Promise.all(
    responses.map(async (response) => {
      if (response.status < 300) return 'ok';
      const { error } = (await response.json()) as {
        error: { code: string; details?: { reason?: string } };
      };
      return error.details?.reason ?? error.code;
    }),
  );

const versionOf = async (memberId: string) => Number((await member(memberId)).version);

const grantedBy = async (response: Response) => (await success(response)).body.granted as unknown[];

const statusOf = async (grantId: string) =>
  (await rows('grants')).find((row) => row.id === grantId)?.status;

/** The kid with two at home, and so with one place. */
async function onePlace() {
  const context = await setUp();
  const { kid } = context.world;
  const adult = await seedAdult(kid.id);
  await seedCarogotchi(kid.id);
  return { ...context, kid, adult, phone: await context.phoneOf('kid') };
}

describe('the last place at home', () => {
  it('E05-REQ-45: of 10 eggs brought home at once, one comes and nine read home_full', async () => {
    const { kid, phone } = await onePlace();
    const eggs = await Promise.all(Array.from({ length: 10 }, () => seedPendingEgg(kid.id)));
    const before = await versionOf(kid.id);

    const found = await outcomes(await Promise.all(eggs.map(({ id }) => claimEgg(phone, id))));

    expect(found.sort()).toEqual([...Array<string>(9).fill('home_full'), 'ok']);
    expect(await atHome(kid.id)).toHaveLength(HOME_MAX);
    expect((await eggsOf(kid.id)).map(({ status }) => status).sort()).toEqual([
      'delivered',
      ...Array<string>(9).fill('pending'),
    ]);
    expect(await versionOf(kid.id)).toBe(before + 1);
    expect(await factTypes()).toEqual(['carogotchi.adopted']);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await usageOf(kid.id)).toMatchObject([{ count: 1 }]);
  });

  it('E05-REQ-45: of five eggs and five that come home, one gets it', async () => {
    const { kid, phone } = await onePlace();
    const calls = [];
    for (let count = 0; count < 5; count += 1) {
      const [egg, resting] = [await seedPendingEgg(kid.id), await seedResting(kid.id)];
      calls.push(
        () => claimEgg(phone, egg.id),
        () => bringHome(phone, resting.id),
      );
    }
    const before = await versionOf(kid.id);

    const found = await outcomes(await Promise.all(calls.map((call) => call())));

    expect(found.sort()).toEqual([...Array<string>(9).fill('home_full'), 'ok']);
    expect(await atHome(kid.id)).toHaveLength(HOME_MAX);
    expect(await versionOf(kid.id)).toBe(before + 1);
  });

  it.each(['a claim', 'a coming home', 'an adoption'])(
    'E05-REQ-45: overtaken by %s that takes it, it reads home_full and saves nothing',
    async (who) => {
      const { kid, phone } = await onePlace();
      const [slowEgg, quick] = [await seedPendingEgg(kid.id), await seedPendingEgg(kid.id)];
      const resting = await seedResting(kid.id);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        if (who === 'a claim') await success(await claimEgg(phone, quick.id), 201);
        else if (who === 'a coming home') await success(await bringHome(phone, resting.id));
        else await seedCarogotchi(kid.id);
        before = await kept();
      });

      await expectStateChanged(await claimEgg(slow.phone, slowEgg.id), 'home_full');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
      expect(await statusOf(slowEgg.id)).toBe('pending');
    },
  );

  it('E05-REQ-45: a coming home that a claim overtakes reads home_full', async () => {
    const { kid, phone } = await onePlace();
    const [egg, resting] = [await seedPendingEgg(kid.id), await seedResting(kid.id)];
    const slow = overtaken(phone, async () => success(await claimEgg(phone, egg.id), 201));

    await expectStateChanged(await bringHome(slow.phone, resting.id), 'home_full');

    expect(await atHome(kid.id)).toHaveLength(HOME_MAX);
  });

  it('E05-REQ-45: a rest before a claim: both are applied, and the Member changes twice', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const [adult] = [await seedAdult(kid.id), await seedBaby(kid.id)];
    const egg = await seedPendingEgg(kid.id);
    const phone = await phoneOf('kid');
    const before = await versionOf(kid.id);
    const slow = overtaken(phone, async () => success(await sendToRest(phone, adult.id)));

    await success(await claimEgg(slow.phone, egg.id), 201);

    expect(await versionOf(kid.id)).toBe(before + 2);
    expect((await atHome(kid.id)).map(({ stage }) => stage).sort()).toEqual(['baby', 'egg']);
    expect(await stored(adult.id)).toMatchObject({ resting: 1 });
  });
});

describe('the same egg', () => {
  it('E05-REQ-45: from two devices at once: one 201, one already_claimed and one Carogotchi', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const egg = await seedPendingEgg(kid.id);
    const phones = [await phoneOf('kid'), await phoneOf('kid')];

    const found = await outcomes(await Promise.all(phones.map((phone) => claimEgg(phone, egg.id))));

    expect(found.sort()).toEqual(['already_claimed', 'ok']);
    expect(await atHome(kid.id)).toHaveLength(1);
    expect(await factTypes()).toEqual(['carogotchi.adopted']);
  });

  it('E05-REQ-45: overtaken by the other device, with room left, it reads already_claimed', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    const other = await phoneOf('kid');
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await success(await claimEgg(other, egg.id), 201);
      before = await kept();
    });

    await expectStateChanged(await claimEgg(slow.phone, egg.id), 'already_claimed');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E05-REQ-45: with the same commandId, overtaken by its twin, answers what the twin saved', async () => {
    const { world, clock, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    const own = await phoneOf('kid');
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(own, async () => {
      twin = await answer(await claimEgg(own, egg.id, commandId));
      clock.advance(1000);
    });

    const late = await answer(await claimEgg(slow.phone, egg.id, commandId));

    expect(twin?.status).toBe(201);
    expect(late).toEqual(twin);
    expect(await atHome(world.kid.id)).toHaveLength(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await usageOf(world.kid.id)).toMatchObject([{ count: 1 }]);
  });

  it('E05-REQ-45: with the same commandId at once, two equal answers', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    const phone = await phoneOf('kid');
    const commandId = newCommandId();

    const [one, two] = await Promise.all([
      claimEgg(phone, egg.id, commandId),
      claimEgg(phone, egg.id, commandId),
    ]);

    const first = await answer(one);
    expect(first.status).toBe(201);
    expect(await answer(two)).toEqual(first);
    expect(await atHome(world.kid.id)).toHaveLength(1);
  });

  it('D-E05-21: the use of the day goes from 399 to 400 before the batch: nothing is saved', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX - 1);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
      before = await kept();
    });

    await expectEnvelope(await claimEgg(slow.phone, egg.id), 409, 'daily_limit_reached');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });
});

/** The kid with two adults to care for, and another phone of theirs. */
async function twoAdults() {
  const context = await carer();
  const second = await seedAdult(context.kid.id, { food: 2000 });
  await testEnv.DB.prepare('DELETE FROM streaks').run();
  return {
    ...context,
    second,
    phone: await context.phoneOf('kid'),
    tablet: await context.phoneOf('kid'),
  };
}

describe('two first cares of the day', () => {
  it('E05-REQ-45: at once on two Carogotchis, on a day that gives an egg: the day counts once, and one egg', async () => {
    const { kid, pet, second, phone, tablet } = await twoAdults();
    await seedDaysInARow(kid.id, 2, NOW);

    const granted = await Promise.all(
      (
        await Promise.all([takeCare(phone, pet.id, 'feed'), takeCare(tablet, second.id, 'feed')])
      ).map(grantedBy),
    );

    expect(granted.map((one) => one.length).sort()).toEqual([0, 1]);
    const [egg, ...others] = await eggsOf(kid.id);
    expect(others).toEqual([]);
    expect(granted.flat()).toMatchObject([{ kind: 'egg', grantId: egg?.id, reason: 'streak' }]);
    expect(await streakOf(kid.id)).toMatchObject({ current: 3, best: 3, version: 2 });
    for (const { id } of [pet, second]) expect(await stored(id)).toMatchObject({ version: 2 });
    expect(await usageOf(kid.id)).toMatchObject([{ count: 2 }]);
    expect(await eggFacts()).toHaveLength(1);
  });

  it.each([
    ['that gives an egg', 2, 1],
    // The unique key of an egg does not help here: only the version of the streak tells.
    ['that gives none', 3, 0],
  ])('E05-REQ-45: overtaken on a day %s, it is applied and adds nothing', async (_, days, eggs) => {
    const { kid, pet, second, phone, tablet } = await twoAdults();
    await seedDaysInARow(kid.id, days, NOW);
    let first: unknown[] = [];
    let after: unknown;
    const slow = overtaken(phone, async () => {
      first = await grantedBy(await takeCare(tablet, second.id, 'feed'));
      after = await streakOf(kid.id);
    });

    expect(await grantedBy(await takeCare(slow.phone, pet.id, 'feed'))).toEqual([]);

    expect(first).toHaveLength(eggs);
    expect(slow.guardedBatches()).toBe(2);
    expect(after).toMatchObject({ current: days + 1, version: 2 });
    expect(await streakOf(kid.id)).toEqual(after);
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await eggsOf(kid.id)).toHaveLength(eggs);
  });

  it('E05-REQ-45 (D-E05-18): the first ones ever: the primary key decides, and there is one row', async () => {
    const { kid, pet, second, phone, tablet } = await twoAdults();
    const slow = overtaken(phone, async () => success(await takeCare(tablet, second.id, 'feed')));

    await success(await takeCare(slow.phone, pet.id, 'feed'));

    expect(slow.guardedBatches()).toBe(2);
    expect(await rows('streaks')).toEqual([
      { member_id: kid.id, current: 1, best: 1, last_day: TODAY, version: 1 },
    ]);
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await factTypes()).toEqual(['care.performed', 'care.performed']);
  });

  it('E05-REQ-45: the same at once', async () => {
    const { pet, second, phone, tablet } = await twoAdults();

    const found = await outcomes(
      await Promise.all([takeCare(phone, pet.id, 'feed'), takeCare(tablet, second.id, 'feed')]),
    );

    expect(found).toEqual(['ok', 'ok']);
    expect(await rows('streaks')).toMatchObject([{ current: 1, best: 1, version: 1 }]);
  });
});

describe('cares of two days, saved the other way round', () => {
  it.each([
    ['with a row', 2],
    ['without one', 0],
  ])(
    'E05-REQ-35, E05-REQ-45: %s, that of the earlier day is applied and leaves the streak alone',
    async (_, days) => {
      const { kid, pet, second, phone, tablet } = await twoAdults();
      if (days) await seedDaysInARow(kid.id, days, NOW);
      // Its request is of today, and that of the other device is of tomorrow.
      const tomorrow = clockOf(tablet, DAY);
      let after: unknown;
      const slow = overtaken(phone, async () => {
        await success(await takeCare(tomorrow, second.id, 'feed'));
        after = await streakOf(kid.id);
      });

      expect(await grantedBy(await takeCare(slow.phone, pet.id, 'feed'))).toEqual([]);

      expect(after).toMatchObject({ current: 1, last_day: clanDay(NOW + DAY) });
      expect(await streakOf(kid.id)).toEqual(after);
      expect(await stored(pet.id)).toMatchObject({ version: 2 });
      expect(await eggsOf(kid.id)).toEqual([]);
    },
  );
});

describe('two growths of the same one', () => {
  async function grown() {
    const context = await setUp();
    const pet = await seedGrownBaby(context.world.kid.id);
    await forgetEvolveEgg(pet.id);
    return { ...context, kid: context.world.kid, pet };
  }

  it('E05-REQ-45: at once: one accepted, the other not_baby, and one egg', async () => {
    const { kid, pet, phoneOf } = await grown();
    const phones = [await phoneOf('kid'), await phoneOf('kid')];

    const found = await outcomes(await Promise.all(phones.map((phone) => evolve(phone, pet.id))));

    expect(found.sort()).toEqual(['not_baby', 'ok']);
    expect(await eggsOf(kid.id)).toHaveLength(1);
    expect(await eggFacts()).toHaveLength(1);
  });

  it('E05-REQ-45: overtaken with the same commandId, it answers the egg that its twin won', async () => {
    const { kid, pet, phoneOf } = await grown();
    const own = await phoneOf('kid');
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(own, async () => {
      twin = await answer(await evolve(own, pet.id, commandId));
    });

    const late = await answer(await evolve(slow.phone, pet.id, commandId));

    expect(twin?.body.granted).toMatchObject([{ kind: 'egg', reason: 'evolve' }]);
    expect(late).toEqual(twin);
    expect(await eggsOf(kid.id)).toHaveLength(1);
  });
});

/** The two commands that give an egg, on one that is about to. */
const GIVING = [
  {
    name: 'care',
    send: (phone: Parameters<typeof takeCare>[0], id: string) => takeCare(phone, id, 'feed'),
    keyOf: (memberId: string, _: string) => `streak:${memberId}:${TODAY}`,
    async ready(memberId: string) {
      const pet = await seedBaby(memberId, { food: 2000 });
      await seedDaysInARow(memberId, 6, NOW);
      return pet;
    },
  },
  {
    name: 'evolve',
    send: (phone: Parameters<typeof takeCare>[0], id: string) => evolve(phone, id),
    keyOf: (_: string, carogotchiId: string) => `evolve-egg:${carogotchiId}`,
    async ready(memberId: string) {
      const pet = await seedGrownBaby(memberId);
      await forgetEvolveEgg(pet.id);
      return pet;
    },
  },
] as const;

describe.each(GIVING)('«$name» that gives an egg', ({ send, keyOf, ready }) => {
  it('E05-REQ-45 (D-E05-19): whose key is taken in each attempt is `conflict` after three, and saves nothing', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const pet = await ready(kid.id);
    const before = await kept();
    const key = keyOf(kid.id, pet.id);
    const phone = await phoneOf('kid');
    // Each attempt finds it free, and somebody else has it when its batch arrives.
    const hooked = hookedStore({
      once: false,
      before: () => seedPendingEgg(kid.id, { grant_key: key }),
      after: () => testEnv.DB.prepare('DELETE FROM grants WHERE grant_key = ?').bind(key).run(),
    });

    await expectEnvelope(
      await send(sameBrowser(phone, { store: hooked.store, clock: phone.app.clock }), pet.id),
      409,
      'conflict',
    );

    expect(hooked.guardedBatches()).toBe(3);
    expect(await kept()).toEqual(before);
    // The egg is still there for the next one.
    expect(await grantedBy(await send(phone, pet.id))).toMatchObject([{ kind: 'egg' }]);
  });

  it('E05-REQ-45: whose key is taken once happens without the egg', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const pet = await ready(kid.id);
    const slow = overtaken(await phoneOf('kid'), () =>
      seedPendingEgg(kid.id, { grant_key: keyOf(kid.id, pet.id) }),
    );

    expect(await grantedBy(await send(slow.phone, pet.id))).toEqual([]);

    expect(slow.guardedBatches()).toBe(2);
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await eggsOf(kid.id)).toHaveLength(1);
    expect(await eggFacts()).toEqual([]);
  });

  it('E05-REQ-45: whose owner is retired before its batch is unauthenticated and saves nothing', async () => {
    const { world, phoneOf, retire } = await setUp();
    const pet = await ready(world.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await retire();
      before = await kept();
    });

    await expectEnvelope(await send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await eggsOf(world.kid.id)).toEqual([]);
  });
});

describe('a claim and the retirement of its owner', () => {
  it('E05-REQ-45: the retirement wins: unauthenticated, and the egg still waits', async () => {
    const { world, phoneOf, retire } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await retire();
      before = await kept();
    });

    await expectEnvelope(await claimEgg(slow.phone, egg.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await statusOf(egg.id)).toBe('pending');
  });

  it('E05-REQ-45: the claim wins: the retirement goes through, and coming back finds the egg right', async () => {
    const { world, clock, phoneOf, comeBack } = await setUp();
    const { kid } = world;
    await seedBaby(kid.id);
    const egg = await seedPendingEgg(kid.id);
    const own = await phoneOf('kid');
    const slow = overtaken(await phoneOf('admin'), async () =>
      success(await claimEgg(own, egg.id), 201),
    );

    await success(await retireMember(slow.phone, kid.id));

    expect(slow.guardedBatches()).toBe(1);
    expect(await member(kid.id)).toMatchObject({ status: 'retired' });
    const [born] = (await atHome(kid.id)).filter((row) => row.stage === 'egg');
    expect(born).toMatchObject({ version: 1, last_updated_at: NOW });
    clock.advance(5 * DAY);
    const phone = await comeBack();
    expect(await stored(String(born?.id))).toMatchObject({ last_updated_at: NOW + 5 * DAY });
    await success(await takeCare(phone, String(born?.id), 'warm'));
    expect(await stored(String(born?.id))).toMatchObject({ warmth: 1 });
  });
});

it('E05-REQ-45: a streak that changes under a reading of the first care is not written over', async () => {
  const { kid, pet, phone } = await twoAdults();
  await seedDaysInARow(kid.id, 2, NOW);
  const slow = overtaken(phone, () =>
    seedStreak(kid.id, { current: 9, last_day: clanDay(NOW - DAY) }).then(() =>
      testEnv.DB.prepare('UPDATE streaks SET version = 8').run(),
    ),
  );

  await success(await takeCare(slow.phone, pet.id, 'feed'));

  expect(await streakOf(kid.id)).toMatchObject({ current: 10, best: 10, version: 9 });
  expect(await eggsOf(kid.id), 'the 10th day gives none').toEqual([]);
});
