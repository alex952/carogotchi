/** A Member with one that rests is retired and comes back: its time is counted once (E05-REQ-11). */
import { beforeEach, describe, expect, it } from 'vitest';
import { listed, stored, success } from '../support/adoption';
import {
  bringHome,
  facts,
  renamePet,
  seedAdult,
  seedBaby,
  seedResting,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { retireMember } from '../support/retirement';
import { seedMember } from '../support/seed';
import { DAY, FIVE_THOUSAND, NOW as L, MINUTE, overtaken, setUp, stats } from './setup';

beforeEach(resetDatabase);

const SECONDS_30 = 30_000;

/** Example B: the adult goes to rest at `L + 600 min + 30 s`, and the kid keeps a baby at home. */
async function exampleB(
  seed: Parameters<typeof seedAdult>[1] = FIVE_THOUSAND,
  restsAt = 600 * MINUTE + SECONDS_30,
) {
  const context = await setUp();
  const { kid } = context.world;
  const baby = await seedBaby(kid.id, { created_at: L - 2000 });
  const pet = await seedAdult(kid.id, {
    created_at: L - 1000,
    hatched_at: L - 900,
    evolved_at: L - 800,
    last_warmed_at: L - 950,
    ...seed,
  });
  context.clock.advance(restsAt);
  await success(await sendToRest(await context.phoneOf('kid'), pet.id));
  return { ...context, kid, baby, pet, rested: await stored(pet.id), restedAt: L + restsAt };
}

describe('while it rests and its owner is retired', () => {
  it('E05-REQ-11: retiring leaves its row and its `version` alone, and saves those at home', async () => {
    const { clock, retire, pet, baby, rested } = await exampleB();
    clock.advance(2 * DAY);

    await retire();

    expect(await stored(pet.id)).toEqual(rested);
    expect(await stored(baby.id)).toMatchObject({ version: 2, last_updated_at: L + 3480 * MINUTE });
  });

  it('E05-REQ-11: retiring does not guard it either: a change in it repeats nothing', async () => {
    const { phoneOf, kid, pet } = await exampleB();
    const own = await phoneOf('kid');
    const slow = overtaken(await phoneOf('admin'), async () =>
      success(await renamePet(own, pet.id, 'Musgo')),
    );

    await success(await retireMember(slow.phone, kid.id));

    expect(slow.guardedBatches()).toBe(1);
    expect(await stored(pet.id)).toMatchObject({ name: 'Musgo', version: 3 });
  });

  it('E05-REQ-11, B2: reactivating moves its instants by the time away, and only those', async () => {
    const { clock, retire, reactivate, pet, rested, restedAt } = await exampleB();
    clock.advance(2 * DAY);
    await retire();
    clock.advance(3 * DAY);

    await reactivate();

    expect(await stored(pet.id)).toEqual({
      ...rested,
      last_updated_at: L + 4920 * MINUTE,
      last_warmed_at: L - 950 + 3 * DAY,
      rested_at: restedAt + 3 * DAY,
      version: 3,
    });
    expect(rested.version).toBe(2);
  });

  it('E05-REQ-11: that of a Member who had been retired for long is only moved too', async () => {
    const { world, clock, reactivate } = await setUp();
    const away = await seedMember(world.familyA.id, { name: 'Vera', retired: true, retiredAt: L });
    const pet = await seedResting(away.id, L - 20 * DAY, FIVE_THOUSAND);
    clock.advance(10 * DAY);

    await reactivate(away.id);

    expect(await stored(pet.id)).toEqual({
      ...pet,
      last_updated_at: L - 10 * DAY,
      rested_at: L - 10 * DAY,
      version: 2,
    });
    expect(await facts()).toEqual([]);
  });
});

/** The stats an hour after coming home `days` after resting, with those retirements in between. */
async function anHourAfter(days: number, retirements: readonly { after: number; days: number }[]) {
  const context = await exampleB();
  const { clock, retire, comeBack, phoneOf, pet, restedAt } = context;
  let phone = await phoneOf('kid');
  for (const away of retirements) {
    clock.advance(away.after * DAY);
    await retire();
    clock.advance(away.days * DAY);
    phone = await comeBack();
  }
  clock.advance(restedAt + days * DAY - clock.now());
  await success(await bringHome(phone, pet.id));
  const home = await stored(pet.id);
  clock.advance(60 * MINUTE);
  const read = (await listed(phone)).carogotchis.find(({ id }) => id === pet.id);
  return { home, read, resting: context.rested };
}

describe('coming home after it', () => {
  it.each([
    ['without any retirement', 10, []],
    ['with one of 3 days', 10, [{ after: 2, days: 3 }]],
    [
      'with two, of 3 and 5 days',
      20,
      [
        { after: 2, days: 3 },
        { after: 4, days: 5 },
      ],
    ],
    ['retired and back at the very end', 10, [{ after: 0, days: 10 }]],
  ])('E05-REQ-24, B3 and B4: %s, an hour later it has 3680', async (_, days, retirements) => {
    const { home, read } = await anHourAfter(days, retirements);

    expect(home).toMatchObject({
      ...stats(3800, 3800, 3800, 3800),
      // The 30 s before resting are still to be counted.
      last_updated_at: L + 600 * MINUTE + days * DAY,
      resting: 0,
      rested_at: null,
      version: 3 + retirements.length,
    });
    expect(read).toMatchObject({ stats: stats(3680, 3680, 3680, 3680), resting: false });
  });

  it('E05-REQ-11, E05-REQ-24, D: a sad one falls sick no earlier, and nothing is dated while away', async () => {
    const sadSince = L - 600 * MINUTE;
    const { clock, retire, comeBack, pet } = await exampleB(
      { food: 1000, wellbeing: 'sad', sad_since: sadSince },
      90_000,
    );
    clock.advance(4 * DAY);
    await retire();
    clock.advance(3 * DAY);
    const phone = await comeBack();
    clock.advance(3 * DAY);
    await success(await bringHome(phone, pet.id));

    expect(await stored(pet.id)).toMatchObject({
      ...stats(998, 7198, 7198, 7198),
      sad_since: sadSince + 10 * DAY,
      last_updated_at: L + MINUTE + 10 * DAY,
    });
    const mood = async () =>
      (await listed(phone)).carogotchis.find(({ id }) => id === pet.id)?.wellbeing;
    const sickAt = L + 840 * MINUTE + 10 * DAY;
    clock.advance(sickAt - 1 - clock.now());
    expect(await mood()).toBe('sad');
    clock.advance(1);
    expect(await mood()).toBe('sick');
  });
});

it('E05-REQ-07, E05-REQ-11: after coming back it still rests, and only for its owner', async () => {
  const { clock, retire, comeBack, seen, pet, baby } = await exampleB();
  await retire();
  clock.advance(DAY);

  const phone = await comeBack();

  expect((await seen()).carogotchis.map(({ id }) => id)).toEqual([baby.id]);
  expect((await listed(phone)).carogotchis).toMatchObject([
    { id: baby.id, resting: false },
    { id: pet.id, resting: true, stats: stats(3800, 3800, 3800, 3800) },
  ]);
});
