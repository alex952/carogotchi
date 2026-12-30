/** The counter-metric of OKR-2 with Carogotchis that rest (E05-REQ-58, D-E05-25, D-E05-63). */
import { beforeEach, describe, expect, it } from 'vitest';
import { stored, success } from '../support/adoption';
import { bringHome, type CarogotchiSeed, seedAdult, seedResting } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { update } from '../support/inspect';
import {
  clanOf,
  during,
  endOf,
  LONG_SICKNESS,
  type MetricsClan,
  MINUTE,
  phoneAt,
  readWeek,
  seedFact,
  seedSettledPet,
  seedSickness,
  startOf,
} from '../support/metrics';
import { reactivateMember, retired } from '../support/retirement';

beforeEach(resetDatabase);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = 3;
const [START, END] = [startOf(WEEK), endOf(WEEK)];
/** Born long before any week that is read. */
const BORN = startOf(1) - 30 * DAY;

async function setUp() {
  const world = await clanOf(2);
  const owner = world.members[1];
  if (!owner) throw new Error('a Member is needed');
  const rests = (restedAt: number, seed: CarogotchiSeed = {}) =>
    seedResting(owner.id, restedAt, { hatched_at: BORN, evolved_at: BORN, ...seed });
  /** One that fell sick at `from` and went to rest like that. */
  const sickAndRests = async (from: number, restedAt: number) => {
    const pet = await rests(restedAt, { wellbeing: 'sick' });
    await seedSickness(pet.id, owner, from);
    return pet;
  };
  return { world, owner, rests, sickAndRests };
}

const sickness = async (world: MetricsClan, week = WEEK) =>
  (await readWeek(world, week, during(9, 0))).counters.okr2LongSick;

describe('who is counted', () => {
  it.each([
    ['long before the week', START - 9 * DAY, 0],
    ['at its first instant', START, 0],
    ['a millisecond later', START + 1, 1],
    ['in the middle of it', START + 3 * DAY, 1],
    ['at its last instant', END - 1, 1],
    ['at the first instant after it', END, 1],
    ['days after it', END + 5 * DAY, 1],
  ])('E05-REQ-58: one that rests since %s', async (_, restedAt, carogotchis) => {
    const { world, rests } = await setUp();
    await rests(restedAt);

    expect(await sickness(world)).toEqual({ count: 0, carogotchis, alarm: false });
  });

  it('E05-REQ-58: it is out of the weeks in which it rests whole, and of no other', async () => {
    const { world, rests } = await setUp();
    await rests(during(WEEK, 2));

    const found = [];
    for (const week of [1, 2, 3, 4, 5]) found.push((await sickness(world, week)).carogotchis);

    expect(found).toEqual([1, 1, 1, 0, 0]);
  });

  it('E05-REQ-58: those that rest do not hide the alarm', async () => {
    const { world, owner, rests } = await setUp();
    const ill = await seedSettledPet(owner.id, during(9, 0), 'sick');
    await seedSickness(ill.id, owner, START - DAY);
    for (let index = 0; index < 3; index += 1) await seedSettledPet(owner.id, during(9, 0));
    await rests(END + DAY);
    // One of five is not more than 20 %.
    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 5, alarm: false });

    for (let index = 0; index < 4; index += 1) await rests(START - DAY);
    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 5, alarm: false });
    // The week after, the fifth one rests too: one of four.
    expect((await sickness(world, WEEK + 2)).carogotchis).toBe(4);
    expect((await sickness(world, WEEK + 2)).alarm).toBe(true);
  });
});

describe('its sickness', () => {
  it.each([START - 6 * DAY, START])(
    'E05-REQ-58: of one that rested the whole week, it is not counted (rests at %i)',
    async (restedAt) => {
      const { world, sickAndRests } = await setUp();
      await sickAndRests(restedAt - 10 * DAY, restedAt);

      expect(await sickness(world)).toEqual({ count: 0, carogotchis: 0, alarm: false });
    },
  );

  it.each([
    ['exactly 4320 minutes', 0, 0],
    ['a millisecond more', 1, 1],
  ])(
    'E05-REQ-58: one that is open ends when it goes to rest: %s, count %i',
    async (_, count, more) => {
      const { world, sickAndRests } = await setUp();
      const restedAt = during(WEEK, 1);
      await sickAndRests(restedAt - LONG_SICKNESS - more, restedAt);

      expect(await sickness(world)).toEqual({ count, carogotchis: 1, alarm: count === 1 });
    },
  );

  it.each([
    ['exactly 4320 minutes', 0, 0],
    ['a millisecond more', 1, 1],
  ])(
    'E05-REQ-58: if it rests after the week, it ends with the week: %s, count %i',
    async (_, count, more) => {
      const { world, sickAndRests } = await setUp();
      await sickAndRests(END - LONG_SICKNESS - more, END + 4 * DAY);

      expect(await sickness(world)).toMatchObject({ count, carogotchis: 1 });
    },
  );

  it('E05-REQ-58: one that was healed before it went to rest is as it was', async () => {
    const { world, owner, rests } = await setUp();
    const pet = await rests(during(WEEK, 5));
    await seedSickness(pet.id, owner, START - 4 * DAY, during(WEEK, 2));

    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  });

  it('E05-REQ-58: the weeks before it went to rest do not change', async () => {
    const { world, sickAndRests } = await setUp();
    await sickAndRests(startOf(2), during(4, 1));

    const found = [];
    for (const week of [1, 2, 3, 4, 5]) {
      const { count, carogotchis } = await sickness(world, week);
      found.push([count, carogotchis]);
    }

    expect(found).toEqual([
      [0, 1],
      [1, 1],
      [1, 1],
      [1, 1],
      [0, 0],
    ]);
  });
});

describe('one that is at home', () => {
  it('E05-REQ-58: a rest that is over is not taken off', async () => {
    const { world, owner } = await setUp();
    // It rested from one day after it fell sick until long after the week, and nothing says so now.
    const pet = await seedAdult(owner.id, {
      hatched_at: BORN,
      wellbeing: 'sick',
      last_updated_at: during(8, 0),
    });
    await seedSickness(pet.id, owner, START + MINUTE);

    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  });

  it('E05-REQ-58 (D-E05-63): a closed week changes when somebody comes home', async () => {
    const { world, owner, sickAndRests } = await setUp();
    const pet = await sickAndRests(START - 2 * DAY, START - DAY);
    expect(await sickness(world)).toEqual({ count: 0, carogotchis: 0, alarm: false });

    await success(await bringHome(await phoneAt(during(8, 0), owner, world.codeId), pet.id));

    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  });

  it('E05-REQ-58 (D-E05-63): and when somebody goes to rest', async () => {
    const { world, owner } = await setUp();
    const pet = await seedAdult(owner.id, { hatched_at: BORN, last_updated_at: during(8, 0) });
    expect((await sickness(world)).carogotchis).toBe(1);

    await update('carogotchis', pet.id, { resting: 1, rested_at: START });

    expect((await sickness(world)).carogotchis).toBe(0);
  });
});

describe('one that rests and whose owner is retired and comes back', () => {
  // Sick on a Wednesday, at rest an hour later, retired on the Monday and back on a Sunday.
  const SICK = during(WEEK, 2);
  const RESTS = SICK + HOUR;
  const AWAY = RESTS + 5 * DAY;
  const BACK = AWAY + 20 * DAY;
  const WEEK_OF_RETURN = 6;

  const countIn = async (world: MetricsClan, week: number, at: number) =>
    (await readWeek(world, week, at)).counters.okr2LongSick;

  it('E05-REQ-58: an hour of sickness is never long, neither in the week of the rest nor in that of the return', async () => {
    const { world, owner, sickAndRests } = await setUp();
    expect(BACK, 'control: the week of the return').toBeGreaterThan(startOf(WEEK_OF_RETURN));
    expect(BACK).toBeLessThan(endOf(WEEK_OF_RETURN));
    expect(BACK - (AWAY - RESTS), 'control: what is saved falls in it').toBeGreaterThan(
      startOf(WEEK_OF_RETURN),
    );
    const pet = await sickAndRests(SICK, RESTS);
    const short = { count: 0, carogotchis: 1, alarm: false };
    expect(await countIn(world, WEEK, AWAY - MINUTE)).toEqual(short);

    await retired(await world.adminAt(AWAY), owner.id);
    expect(await countIn(world, WEEK, BACK - MINUTE)).toEqual(short);
    await success(await reactivateMember(await world.adminAt(BACK), owner.id));

    expect((await stored(pet.id)).rested_at, 'control: it has moved').toBe(RESTS + BACK - AWAY);
    const later = endOf(WEEK_OF_RETURN) + HOUR;
    expect(await countIn(world, WEEK, later)).toEqual(short);
    // It rested the whole of it.
    expect(await countIn(world, WEEK_OF_RETURN, later)).toEqual({ ...short, carogotchis: 0 });
  });

  it('E05-REQ-58: nor after two retirements', async () => {
    const { world, owner, sickAndRests } = await setUp();
    await sickAndRests(SICK, RESTS);
    for (const [away, back] of [
      [AWAY, AWAY + 3 * DAY],
      [AWAY + 5 * DAY, BACK],
    ] as const) {
      await retired(await world.adminAt(away), owner.id);
      await success(await reactivateMember(await world.adminAt(back), owner.id));
    }

    const later = endOf(WEEK_OF_RETURN) + HOUR;
    expect(await countIn(world, WEEK, later)).toEqual({ count: 0, carogotchis: 1, alarm: false });
    for (const week of [4, 5, 6]) {
      expect((await countIn(world, week, later)).count, `week ${week}`).toBe(0);
    }
  });

  it('E05-REQ-58: one that went to rest once its owner was back is counted until then', async () => {
    const { world, owner } = await setUp();
    // It fell sick before the retirement, which does not count, and is long 3 days after the return.
    const sickAt = during(WEEK, 2);
    const pet = await seedAdult(owner.id, {
      hatched_at: BORN,
      wellbeing: 'sick',
      last_updated_at: sickAt + HOUR,
    });
    await seedSickness(pet.id, owner, sickAt);
    await retired(await world.adminAt(sickAt + HOUR), owner.id);
    const back = during(4, 0);
    await success(await reactivateMember(await world.adminAt(back), owner.id));
    await update('carogotchis', pet.id, { resting: 1, rested_at: back + 4 * DAY });

    expect(await countIn(world, 4, during(9, 0))).toEqual({
      count: 1,
      carogotchis: 1,
      alarm: true,
    });
  });
});

it('E05-REQ-58 (D-E05-25): who rested sick for 10 days and is healed an hour after coming home counts as long', async () => {
  const { world, owner, sickAndRests } = await setUp();
  const restedAt = START + DAY;
  const pet = await sickAndRests(restedAt - HOUR, restedAt);
  const home = restedAt + 10 * DAY;
  await success(await bringHome(await phoneAt(home, owner, world.codeId), pet.id));
  await seedFact({
    type: 'carogotchi.recovered',
    at: home + HOUR,
    actor: owner,
    carogotchiId: pet.id,
  });

  for (const week of [WEEK, WEEK + 1]) {
    expect(await sickness(world, week)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  }
});
