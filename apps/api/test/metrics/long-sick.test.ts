/** The counter-metric of OKR-2: Carogotchis that were sick for more than 3 days (E02-REQ-129). */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedBaby, seedCarogotchi } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import {
  clanOf,
  during,
  endOf,
  LONG_SICKNESS,
  type MetricsClan,
  MINUTE,
  readWeek,
  seedFact,
  seedNeglectedPet,
  seedSettledPet,
  seedSickness,
  startOf,
} from '../support/metrics';
import { retired } from '../support/retirement';
import { seedMember, seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const DAY = 86_400_000;
/** The week that most of these read, and its end. */
const WEEK = 2;
const END = endOf(WEEK);

async function setUp() {
  const world = await clanOf(2);
  const owner = world.members[1];
  if (!owner) throw new Error('a Member is needed');
  return { world, owner };
}

const sickness = async (world: MetricsClan, week = WEEK) =>
  (await readWeek(world, week)).counters.okr2LongSick;

/** One Carogotchi with a saved sickness from `from` to `to`, or still sick. */
async function savedSickness(from: number, to?: number) {
  const context = await setUp();
  // Far enough for nothing to be pending in any week that is read.
  const until = END + 100 * DAY;
  const pet = await seedSettledPet(context.owner.id, until, to === undefined ? 'sick' : 'well');
  await seedSickness(pet.id, context.owner, from, to);
  return { ...context, pet };
}

describe('the 20 %', () => {
  it.each([
    [0, 0, false],
    [1, 5, false],
    [1, 4, true],
    [2, 10, false],
    [3, 10, true],
    [1, 1, true],
  ])('E02-REQ-129: %i sick of %i Carogotchis: alarm %s', async (sick, all, alarm) => {
    const { world, owner } = await setUp();
    for (let index = 0; index < all; index += 1) {
      const pet = await seedSettledPet(owner.id, END, index < sick ? 'sick' : 'well');
      if (index < sick) await seedSickness(pet.id, owner, startOf(WEEK));
    }

    expect(await sickness(world)).toEqual({ count: sick, carogotchis: all, alarm });
  });
});

describe('more than 4320 minutes', () => {
  it.each([
    ['exactly 4320 minutes', 0, 0],
    ['a millisecond more', 1, 1],
  ])('E02-REQ-129: saved and still sick, %s: count %i', async (_, count, more) => {
    const { world } = await savedSickness(END - LONG_SICKNESS - more);

    expect(await sickness(world)).toMatchObject({ count, carogotchis: 1 });
  });

  it.each([
    ['exactly 4320 minutes', 0, 0],
    ['a minute more', 1, MINUTE],
  ])('E02-REQ-129: not saved by any command, %s: count %i', async (_, count, more) => {
    const { world, owner } = await setUp();
    await seedNeglectedPet(owner.id, END - LONG_SICKNESS - more);

    expect(await sickness(world)).toMatchObject({ count, carogotchis: 1 });
  });

  it('E02-REQ-129: a change that is both saved and pending is one', async () => {
    const { world, owner } = await setUp();
    const sickAt = END - LONG_SICKNESS - MINUTE;
    const pet = await seedNeglectedPet(owner.id, sickAt);
    await seedSickness(pet.id, owner, sickAt);

    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  });
});

describe('across weeks', () => {
  it('E02-REQ-129: one that starts on Friday is long only in the next week, and stays', async () => {
    const { world } = await savedSickness(during(WEEK, 4));

    expect((await sickness(world, WEEK)).count).toBe(0);
    expect((await sickness(world, WEEK + 1)).count).toBe(1);
    expect((await sickness(world, WEEK + 2)).count).toBe(1);
  });

  it('E02-REQ-129: one healed on Tuesday counts in the week of that Tuesday and in no later one', async () => {
    const { world } = await savedSickness(during(WEEK, 4), during(WEEK + 1, 1));

    expect((await sickness(world, WEEK)).count).toBe(0);
    expect((await sickness(world, WEEK + 1)).count).toBe(1);
    expect((await sickness(world, WEEK + 2)).count).toBe(0);
  });

  it.each([
    ['at its first instant', 0, 0],
    ['a millisecond later', 1, 1],
  ])('E02-REQ-129: healed %s, it counts %i in that week', async (_, count, later) => {
    const { world } = await savedSickness(END - 5 * DAY, END + later);

    expect((await sickness(world, WEEK)).count).toBe(1);
    expect((await sickness(world, WEEK + 1)).count).toBe(count);
  });

  it('E02-REQ-129: what was before week 1 counts for the length', async () => {
    const { world } = await savedSickness(startOf(1) - 10 * DAY, startOf(1) + MINUTE);

    expect((await sickness(world, 1)).count).toBe(1);
  });

  it('E02-REQ-129: nor does a pending one forget the week in which it started', async () => {
    const { world, owner } = await setUp();
    await seedNeglectedPet(owner.id, during(1, 2));

    expect((await sickness(world, 1)).count).toBe(1);
    expect((await sickness(world, 2)).count).toBe(1);
  });

  it('E02-REQ-129: a recovery at the instant of a sickness heals that one', async () => {
    const { world, owner } = await setUp();
    const pet = await seedSettledPet(owner.id, END);
    // If it healed only what started before, the second one would last until the end of the week.
    const again = startOf(WEEK) + DAY;
    await seedSickness(pet.id, owner, again - DAY / 24, again);
    await seedFact({ type: 'carogotchi.became_sick', at: again, owner, carogotchiId: pet.id });

    expect(await sickness(world)).toMatchObject({ count: 0, carogotchis: 1 });
  });

  it('E02-REQ-129: two short ones are not added', async () => {
    const { world, owner } = await setUp();
    const pet = await seedSettledPet(owner.id, END);
    for (const from of [startOf(WEEK), startOf(WEEK) + 3 * DAY]) {
      await seedSickness(pet.id, owner, from, from + 3000 * MINUTE);
    }

    expect(await sickness(world)).toMatchObject({ count: 0, carogotchis: 1 });
  });

  it('E02-REQ-129: two long ones of one Carogotchi count once', async () => {
    const { world, owner } = await setUp();
    const pet = await seedSettledPet(owner.id, END);
    await seedSickness(pet.id, owner, startOf(WEEK) - 4 * DAY, startOf(WEEK) + MINUTE);
    await seedSickness(pet.id, owner, startOf(WEEK) + DAY, startOf(WEEK) + 5 * DAY);

    expect(await sickness(world)).toMatchObject({ count: 1, carogotchis: 1 });
  });
});

describe('with retired time', () => {
  const FROM = startOf(WEEK) + DAY / 24;
  const TO = FROM + 5 * DAY;

  it.each([
    ['exactly 4320 minutes are left', 0, 0],
    ['a millisecond more is left', 1, 1],
  ])('E02-REQ-129: when %s without it: count %i', async (_, count, more) => {
    const { world, owner } = await savedSickness(FROM, TO);
    const away = TO - FROM - LONG_SICKNESS - more;
    await seedRetirement(owner.id, FROM + MINUTE, FROM + MINUTE + away);

    expect((await sickness(world)).count).toBe(count);
  });

  it('E02-REQ-129: a retirement does not split it: before and after are added', async () => {
    const before = 3000 * MINUTE;
    const { world, owner } = await savedSickness(startOf(WEEK), startOf(WEEK) + 2 * before + DAY);
    await seedRetirement(owner.id, startOf(WEEK) + before, startOf(WEEK) + before + DAY);

    expect((await sickness(world)).count).toBe(1);
  });
});

describe('what does not count', () => {
  it('E02-REQ-129: a row that is sick without its fact', async () => {
    const { world, owner } = await setUp();
    await seedSettledPet(owner.id, END + DAY, 'sick');

    expect(await sickness(world)).toEqual({ count: 0, carogotchis: 1, alarm: false });
  });

  it('E02-REQ-129: being sad', async () => {
    const { world, owner } = await setUp();
    const pet = await seedSettledPet(owner.id, END);
    await seedFact({ type: 'carogotchi.became_sad', at: startOf(1), owner, carogotchiId: pet.id });

    expect((await sickness(world)).count).toBe(0);
  });

  it('E02-REQ-129: an egg, or one that hatched at the end or later', async () => {
    const { world, owner } = await setUp();
    await seedCarogotchi(owner.id, { last_updated_at: startOf(1) });
    await seedBaby(owner.id, { hatched_at: END, last_updated_at: END });
    await seedBaby(owner.id, { hatched_at: END + MINUTE, last_updated_at: END + MINUTE });
    await seedBaby(owner.id, { hatched_at: END - 1, last_updated_at: END - 1 });

    expect(await sickness(world)).toEqual({ count: 0, carogotchis: 1, alarm: false });
  });

  it('E02-REQ-129, E02-REQ-125: a Carogotchi of whoever was not active at the end', async () => {
    const { world, owner } = await setUp();
    const late = await seedMember(world.families[0]?.id as string, { createdAt: END });
    await seedNeglectedPet(owner.id, startOf(WEEK));
    await seedRetirement(owner.id, END - 1);
    const pet = await seedSettledPet(late.id, END, 'sick');
    await seedSickness(pet.id, late, startOf(WEEK));

    expect(await sickness(world)).toEqual({ count: 0, carogotchis: 0, alarm: false });
  });
});

describe('owners retired after the week', () => {
  it('E02-REQ-129: by the route, which saves what was pending', async () => {
    const { world, owner } = await setUp();
    await seedNeglectedPet(owner.id, END - LONG_SICKNESS - MINUTE);
    await retired(await world.adminAt(during(WEEK + 1, 1)), owner.id);

    expect(await sickness(world)).toEqual({ count: 1, carogotchis: 1, alarm: true });
  });

  it.each([
    ['long', 1, MINUTE],
    // It would be long if it were advanced to the retirement and not to the end of the week.
    ['not long', 0, 0],
  ])('E02-REQ-129: by seed, never saved, a %s one: count %i', async (_, count, more) => {
    const { world, owner } = await setUp();
    await seedNeglectedPet(owner.id, END - LONG_SICKNESS - more);
    await seedRetirement(owner.id, END + 10 * DAY);

    expect(await sickness(world)).toMatchObject({ count, carogotchis: 1 });
  });
});

it('E02-REQ-129, E02-REQ-131: more than 90 Members and Carogotchis are all counted', async () => {
  const world = await clanOf(1);
  const family = world.families[0]?.id as string;
  for (let index = 0; index < 95; index += 1) {
    const owner = await seedMember(family, { name: `Relleno ${index}`, createdAt: TEST_NOW });
    const pet = await seedSettledPet(owner.id, END, 'sick');
    await seedSickness(pet.id, owner, startOf(WEEK));
  }

  expect(await sickness(world)).toEqual({ count: 95, carogotchis: 95, alarm: true });
});
