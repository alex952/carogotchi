/** `POST /api/carogotchis/{id}/rest`: what it saves, what it answers and why it is refused. */
import { beforeEach, describe, expect, it } from 'vitest';
import { listed, stored, success, usageOf } from '../support/adoption';
import { factLines } from '../support/care';
import {
  DAILY_MAX,
  facts,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { clanDay } from '../support/seams';
import {
  ALL_RESTING,
  DAY,
  expectRefusal,
  FIVE_THOUSAND,
  NOW as L,
  MINUTE,
  member,
  petOf,
  recorded,
  setUp,
  stats,
  tableOf,
} from './setup';

beforeEach(resetDatabase);

/** The kid, with a baby that stays at home and the adult of the examples. */
async function twoAtHome(seed: Parameters<typeof seedAdult>[1] = FIVE_THOUSAND) {
  const context = await setUp();
  const { kid } = context.world;
  const stays = await seedBaby(kid.id, { created_at: L - 2000 });
  const adult = await seedAdult(kid.id, { created_at: L - 1000, ...seed });
  return { ...context, kid, stays, adult, phone: await context.phoneOf('kid') };
}

describe('example A1 through the route', () => {
  it('E05-REQ-03: after 600 minutes it is saved with 3800 in the four, and resting', async () => {
    const { clock, phone, kid, adult, stays } = await twoAtHome();
    const before = await member(kid.id);
    clock.advance(600 * MINUTE);
    const now = clock.now();

    await success(await sendToRest(phone, adult.id));

    expect(await stored(adult.id)).toEqual({
      ...adult,
      ...stats(3800, 3800, 3800, 3800),
      last_updated_at: now,
      resting: 1,
      rested_at: now,
      version: 2,
    });
    expect(await stored(stays.id), 'the other one is left alone').toEqual(stays);
    // Local D1 runs one batch at a time: only this shows the row that the two home guards share.
    expect(await member(kid.id)).toEqual({ ...before, version: Number(before.version) + 1 });
    expect(await usageOf(kid.id)).toMatchObject([{ count: 1, clan_day: clanDay(now) }]);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await facts(), 'resting is not told').toEqual([]);
  });

  it('E05-REQ-03: answers the view of its owner, with the real `serverNow`', async () => {
    const { clock, phone, kid, adult } = await twoAtHome();
    clock.advance(600 * MINUTE);

    const { body } = await success(await sendToRest(phone, adult.id));

    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'serverNow']);
    expect(body.serverNow).toBe(clock.now());
    expect(body.carogotchi).toMatchObject({
      id: adult.id,
      ownerId: kid.id,
      name: 'Brote',
      stage: 'adult',
      stats: stats(3800, 3800, 3800, 3800),
      wellbeing: 'well',
      resting: true,
      actions: ALL_RESTING,
      version: 2,
    });
    expect((await listed(phone)).carogotchis.at(-1)).toEqual(body.carogotchi);
  });

  it('E05-REQ-03, B1: the seconds left over are in `rested_at` and not in the state', async () => {
    const { clock, phone, adult } = await twoAtHome();
    clock.advance(600 * MINUTE + 30_000);

    await success(await sendToRest(phone, adult.id));

    expect(await stored(adult.id)).toMatchObject({
      ...stats(3800, 3800, 3800, 3800),
      last_updated_at: L + 600 * MINUTE,
      rested_at: L + 600 * MINUTE + 30_000,
    });
  });
});

describe('the batch', () => {
  it('E05-REQ-03, E05-REQ-77 (D-E05-15): one, with its guards and its statements', async () => {
    const { phone, kid, adult } = await twoAtHome();
    const { phone: watched, batches } = recorded(phone);

    await success(await sendToRest(watched, adult.id));

    expect(batches).toHaveLength(1);
    expect(batches[0]?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'versionIs', table: 'carogotchis', id: adult.id, version: 1 },
      { name: 'nonEggAtHomeAtLeast', memberId: kid.id, min: 2 },
      {
        name: 'usageBelow',
        memberId: kid.id,
        usageType: 'command',
        clanDay: clanDay(L),
        max: DAILY_MAX,
      },
    ]);
    expect(batches[0]?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'members',
      'daily_usage',
      'command_receipts',
    ]);
  });
});

describe('what time has done until then', () => {
  it('E05-REQ-03: saves the changes that were pending, dated when they happened, and nothing else', async () => {
    const { clock, phone, adult } = await twoAtHome({});
    clock.advance(5000 * MINUTE);

    await success(await sendToRest(phone, adult.id));

    expect(await factLines()).toEqual([
      {
        type: 'carogotchi.became_sad',
        actor: null,
        at: L + 2880 * MINUTE,
        recorded: clock.now(),
        payload: { stats: ['food', 'hygiene', 'happiness', 'energy'] },
      },
      {
        type: 'carogotchi.became_sick',
        actor: null,
        at: L + 4320 * MINUTE,
        recorded: clock.now(),
        payload: expect.anything(),
      },
    ]);
    expect(await stored(adult.id)).toMatchObject({ wellbeing: 'sick', resting: 1 });
  });

  it.each([
    ['sad', { food: 100, wellbeing: 'sad', sad_since: L - 1000 }],
    ['sick', { food: 0, wellbeing: 'sick' }],
    ['asleep', { energy: 2000, asleep: 1 }],
  ] as const)('E05-REQ-03 (D-E05-32): one that is %s can rest, and stays so', async (_, seed) => {
    const { phone, adult } = await twoAtHome(seed);

    const pet = await petOf(await sendToRest(phone, adult.id));

    expect(pet).toMatchObject({ resting: true, asleep: 'asleep' in seed });
    expect(await stored(adult.id)).toEqual({ ...adult, resting: 1, rested_at: L, version: 2 });
  });
});

describe('who can rest', () => {
  it.each([
    ['a baby', [seedBaby]],
    ['another adult', [seedAdult]],
    ['a baby and an egg', [seedBaby, seedCarogotchi]],
  ])('E05-REQ-03: an adult with %s at home', async (_, others) => {
    const { world, phoneOf } = await setUp();
    for (const seed of others) await seed(world.kid.id);
    const adult = await seedAdult(world.kid.id);

    expect(await petOf(await sendToRest(await phoneOf('kid'), adult.id))).toMatchObject({
      resting: true,
    });
  });

  it.each([
    ['an egg', seedCarogotchi],
    ['an egg that can hatch', seedReadyEgg],
    ['a baby', seedBaby],
    ['a baby that can grow', seedGrownBaby],
  ])('E05-REQ-04: not %s: not_adult', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await seedAdult(world.kid.id);
    const young = await seed(world.kid.id);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), young.id), 'not_adult');
  });

  it('E05-REQ-04: not one that already rests, which stays as it was days later', async () => {
    const { world, clock, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    clock.advance(3 * DAY);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), resting.id), 'resting');
  });
});

describe('somebody who is not an egg stays at home (D-E05-11)', () => {
  const adult = (memberId: string) => seedAdult(memberId);

  it.each([
    ['alone', []],
    ['with an egg', [seedCarogotchi]],
    ['with two eggs, one of which can hatch', [seedCarogotchi, seedReadyEgg]],
    ['with two adults that rest', [seedResting, seedResting]],
    ['with an egg and an adult that rests', [seedCarogotchi, seedResting]],
  ])('E05-REQ-04: an adult %s is last_at_home', async (_, others) => {
    const { world, phoneOf } = await setUp();
    for (const seed of others) await seed(world.kid.id);
    const last = await adult(world.kid.id);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), last.id), 'last_at_home');
  });

  it('E05-REQ-04: those of another Member do not count', async () => {
    const { world, phoneOf } = await setUp();
    await adult(world.other.id);
    await adult(world.tutor.id);
    const last = await adult(world.kid.id);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), last.id), 'last_at_home');
  });

  it('E05-REQ-04: of three adults two can rest, one after the other, and the third cannot', async () => {
    const { world, phoneOf } = await setUp();
    const [one, two, three] = [
      await adult(world.kid.id),
      await adult(world.kid.id),
      await adult(world.kid.id),
    ];
    const phone = await phoneOf('kid');

    await success(await sendToRest(phone, one.id));
    await success(await sendToRest(phone, two.id));

    await expectRefusal(() => sendToRest(phone, three.id), 'last_at_home');
    expect(await member(world.kid.id)).toMatchObject({ version: 3 });
  });
});

describe('the order of the refusals', () => {
  it('E05-REQ-04: not_adult goes first, also for the only one and with the day used up', async () => {
    for (const seed of [seedCarogotchi, seedBaby]) {
      await resetDatabase();
      const { world, phoneOf } = await setUp();
      const only = await seed(world.kid.id);
      await seedUsage(world.kid.id, DAILY_MAX);

      await expectRefusal(async () => sendToRest(await phoneOf('kid'), only.id), 'not_adult');
    }
  });

  it('E05-REQ-04: then `resting`, also with only one at home and the day used up', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), resting.id), 'resting');
  });

  it('E05-REQ-04 (D-E05-21): then last_at_home, before the limit of the day', async () => {
    const { world, phoneOf } = await setUp();
    await seedCarogotchi(world.kid.id);
    const last = await seedAdult(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);

    await expectRefusal(async () => sendToRest(await phoneOf('kid'), last.id), 'last_at_home');
  });
});
