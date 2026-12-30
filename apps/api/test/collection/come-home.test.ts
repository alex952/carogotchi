/** `POST /api/carogotchis/{id}/come-home`: as if the time that it rested had not passed. */
import { beforeEach, describe, expect, it } from 'vitest';
import { listed, stored, success, usageOf } from '../support/adoption';
import { factLines } from '../support/care';
import {
  bringHome,
  DAILY_MAX,
  facts,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedItemGrants,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { clanDay } from '../support/seams';
import {
  DAY,
  expectRefusal,
  FIVE_THOUSAND,
  HOME_MAX,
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

it('E05-REQ-02 (D-E05-01): three are at home at most', () => {
  expect(HOME_MAX).toBe(3);
});

/** The adult of the examples goes to rest `minutes` after `L`, and the kid keeps a baby at home. */
async function exampleA(
  seed: Parameters<typeof seedAdult>[1] = FIVE_THOUSAND,
  restsAt = 600 * MINUTE,
) {
  const context = await setUp();
  const { kid } = context.world;
  await seedBaby(kid.id, { created_at: L - 2000 });
  const pet = await seedAdult(kid.id, {
    created_at: L - 1000,
    hatched_at: L - 900,
    evolved_at: L - 800,
    ...seed,
  });
  context.clock.advance(restsAt);
  await success(await sendToRest(await context.phoneOf('kid'), pet.id));
  return { ...context, kid, pet, rested: await stored(pet.id), restedAt: context.clock.now() };
}

describe('examples A2 and A3 through the routes', () => {
  it('E05-REQ-08, A2: ten days later it is saved with the same stats and its instant moved', async () => {
    const { clock, phoneOf, kid, pet, rested } = await exampleA();
    clock.advance(10 * DAY);
    const before = await member(kid.id);

    const { body } = await success(await bringHome(await phoneOf('kid'), pet.id));

    expect(await stored(pet.id)).toEqual({
      ...rested,
      last_updated_at: L + 15_000 * MINUTE,
      resting: 0,
      rested_at: null,
      version: 3,
    });
    expect(await member(kid.id)).toEqual({ ...before, version: Number(before.version) + 1 });
    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'serverNow']);
    expect(body).toMatchObject({
      serverNow: clock.now(),
      carogotchi: {
        id: pet.id,
        resting: false,
        stats: stats(3800, 3800, 3800, 3800),
        actions: { warm: 'not_egg', feed: 'ok', clean: 'ok', play: 'ok', wake: 'awake' },
        version: 3,
      },
    });
    expect(await facts(), 'coming home is not told').toEqual([]);
  });

  it('E05-REQ-10, A3: an hour later it has 3680, as if the ten days had not passed', async () => {
    const { clock, phoneOf, pet } = await exampleA();
    clock.advance(10 * DAY);
    const phone = await phoneOf('kid');
    await success(await bringHome(phone, pet.id));
    clock.advance(60 * MINUTE);

    const found = (await listed(phone)).carogotchis.find(({ id }) => id === pet.id);

    expect(found?.stats).toEqual(stats(3680, 3680, 3680, 3680));
  });

  it('E05-REQ-08, B: the 30 s before resting count when it is back', async () => {
    const { clock, phoneOf, pet } = await exampleA(FIVE_THOUSAND, 600 * MINUTE + 30_000);
    clock.advance(10 * DAY);
    const phone = await phoneOf('kid');
    await success(await bringHome(phone, pet.id));
    expect(await stored(pet.id)).toMatchObject({ last_updated_at: L + 15_000 * MINUTE });
    clock.advance(30_000);

    const found = (await listed(phone)).carogotchis.find(({ id }) => id === pet.id);

    expect(found?.stats).toEqual(stats(3798, 3798, 3798, 3798));
  });

  it('E05-REQ-08, D: a sad one falls sick no earlier, and nothing is dated while it rested', async () => {
    const sadSince = L - 600 * MINUTE;
    const { clock, world, phoneOf, pet } = await exampleA(
      { food: 1000, wellbeing: 'sad', sad_since: sadSince },
      90_000,
    );
    clock.advance(10 * DAY);
    await success(await bringHome(await phoneOf('kid'), pet.id));
    expect(await stored(pet.id)).toMatchObject({
      ...stats(998, 7198, 7198, 7198),
      sad_since: sadSince + 10 * DAY,
      last_updated_at: L + MINUTE + 10 * DAY,
    });
    clock.advance(2 * DAY);
    await seedItemGrants(world.kid.id, pet.id, clock.now());

    await success(await takeCare(await phoneOf('kid'), pet.id, 'feed'));

    expect((await factLines()).map(({ type, at }) => ({ type, at }))).toEqual([
      { type: 'carogotchi.became_sick', at: L + 840 * MINUTE + 10 * DAY },
      { type: 'care.performed', at: clock.now() },
    ]);
  });

  it('E05-REQ-08: resting again starts from there', async () => {
    const { clock, phoneOf, pet } = await exampleA();
    const phone = await phoneOf('kid');
    clock.advance(10 * DAY);
    await success(await bringHome(phone, pet.id));
    clock.advance(60 * MINUTE);
    await success(await sendToRest(phone, pet.id));
    clock.advance(5 * DAY);

    await success(await bringHome(phone, pet.id));

    expect(await stored(pet.id)).toMatchObject({
      ...stats(3680, 3680, 3680, 3680),
      last_updated_at: clock.now(),
      resting: 0,
      version: 5,
    });
  });
});

describe('the batch', () => {
  it('E05-REQ-08, E05-REQ-13 (D-E05-15): one, with its guards and its statements', async () => {
    const { clock, phoneOf, kid, pet } = await exampleA();
    clock.advance(10 * DAY);
    const { phone, batches } = recorded(await phoneOf('kid'));

    await success(await bringHome(phone, pet.id));

    expect(batches).toHaveLength(1);
    expect(batches[0]?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'versionIs', table: 'carogotchis', id: pet.id, version: 2 },
      { name: 'carogotchisAtHomeBelow', memberId: kid.id, max: HOME_MAX },
      {
        name: 'usageBelow',
        memberId: kid.id,
        usageType: 'command',
        clanDay: clanDay(clock.now()),
        max: DAILY_MAX,
      },
    ]);
    expect(batches[0]?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'members',
      'daily_usage',
      'command_receipts',
    ]);
    expect(batches[0]?.facts ?? []).toEqual([]);
  });
});

describe('when there is room', () => {
  it.each([
    ['one at home', [seedAdult]],
    ['two at home', [seedAdult, seedBaby]],
    ['two eggs at home', [seedCarogotchi, seedCarogotchi]],
    ['two at home and four that rest', [seedAdult, seedBaby, ...Array(4).fill(seedResting)]],
  ])('E05-REQ-02, E05-REQ-08: with %s it comes home', async (_, others) => {
    const { world, phoneOf } = await setUp();
    const [pet] = await seedInOrder(world.kid.id, [
      (id, seed) => seedResting(id, L, seed),
      ...others.map(
        (seed) => (id: string, at: object) =>
          seed === seedResting ? seedResting(id, L, at) : seed(id, at),
      ),
    ]);
    // A full house of somebody else says nothing of this one.
    for (let count = 0; count < HOME_MAX; count += 1) await seedAdult(world.other.id);

    expect(await petOf(await bringHome(await phoneOf('kid'), String(pet?.id)))).toMatchObject({
      resting: false,
    });
  });
});

describe('when it is refused', () => {
  it.each([
    ['three adults', [seedAdult, seedAdult, seedAdult]],
    ['a baby and two eggs', [seedBaby, seedCarogotchi, seedCarogotchi]],
    ['three eggs', [seedCarogotchi, seedCarogotchi, seedCarogotchi]],
    // Nothing leaves so many: the limit is «three or more».
    ['four', [seedAdult, seedBaby, seedCarogotchi, seedAdult]],
  ])('E05-REQ-09: with %s at home it is home_full', async (_, others) => {
    const { world, phoneOf } = await setUp();
    for (const seed of others) await seed(world.kid.id);
    const pet = await seedResting(world.kid.id);

    await expectRefusal(async () => bringHome(await phoneOf('kid'), pet.id), 'home_full');
  });

  it('E05-REQ-02, E05-REQ-09: home_full until another adult goes to rest', async () => {
    const { world, phoneOf } = await setUp();
    const one = await seedAdult(world.kid.id);
    await seedAdult(world.kid.id);
    await seedCarogotchi(world.kid.id);
    const pet = await seedResting(world.kid.id);
    const phone = await phoneOf('kid');
    await expectRefusal(() => bringHome(phone, pet.id), 'home_full');

    await success(await sendToRest(phone, one.id));

    await success(await bringHome(phone, pet.id));
    await expectRefusal(() => bringHome(phone, one.id), 'home_full');
  });

  it.each([
    ['an adult', seedAdult],
    ['a baby', seedBaby],
    ['an egg', seedCarogotchi],
  ])('E05-REQ-09: %s at home is not_resting', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seed(world.kid.id);

    await expectRefusal(async () => bringHome(await phoneOf('kid'), pet.id), 'not_resting');
  });

  it('E05-REQ-09: not_resting goes before home_full, and both before the limit of the day', async () => {
    const { world, phoneOf } = await setUp();
    const [atHome] = [
      await seedAdult(world.kid.id),
      await seedBaby(world.kid.id),
      await seedCarogotchi(world.kid.id),
    ];
    const resting = await seedResting(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);
    const phone = await phoneOf('kid');

    await expectRefusal(() => bringHome(phone, atHome.id), 'not_resting');
    await expectRefusal(() => bringHome(phone, resting.id), 'home_full');
  });
});

it('E05-REQ-08 (D-E05-21): coming home counts as one command of the day, and leaves one receipt', async () => {
  const { world, phoneOf } = await setUp();
  await seedAdult(world.kid.id);
  const pet = await seedResting(world.kid.id);

  await success(await bringHome(await phoneOf('kid'), pet.id));

  expect(await usageOf(world.kid.id)).toMatchObject([{ count: 1, clan_day: clanDay(L) }]);
  expect(await rows('command_receipts')).toHaveLength(1);
});
