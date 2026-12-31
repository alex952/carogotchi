/**
 * `counters.okr4TopFamilyPair`: whether the eggs of friendship are all of the same two Families (R231 and
 * R232 of CONTRACTS-7.2.md). Its weeks are those of `friendship-eggs.test.ts`.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { adopted } from '../support/adoption';
import { claimEgg, seedBaby } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { dated, friendshipEggsOf, ROOMY, seedFriendship, sendDate } from '../support/friendship';
import { update } from '../support/inspect';
import {
  answered,
  clanOf,
  dayOf,
  during,
  endOf,
  type FactSeed,
  type MetricsClan,
  phoneAt,
  readMetrics,
  readWeek,
  seedFact,
  startOf,
} from '../support/metrics';
import { createD1Store, okr4FamilyPairs } from '../support/seams';
import { seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const SECOND = 1000;
type Person = MetricsClan['members'][number];

/** Four Families: the first one has two Members, who are of it alike. */
async function setUp() {
  const world = await clanOf(2, 1, 1, 1);
  const [a, a2, b, c, d] = world.members;
  if (!a || !a2 || !b || !c || !d) throw new Error('five Members are needed');
  return { world, a, a2, b, c, d };
}

const granted = (actor: Person, owner: Person, at: number, changes: Partial<FactSeed> = {}) =>
  seedFact({ type: 'egg.granted', origin: 'friendship', at, actor, owner, ...changes });

/** A milestone: an egg for each of the two, whose author is the other one. */
async function milestone(one: Person, other: Person, at = during(1, 1)) {
  await granted(other, one, at);
  await granted(one, other, at);
}

const topPair = async (world: MetricsClan, week = 1, at?: number) =>
  (await readWeek(world, week, at)).counters.okr4TopFamilyPair;

describe('the pair of Families with the most (R231)', () => {
  it.each([
    // The eggs of A and B, of C and D, and of A and C.
    ['none', [0, 0, 0], { topCount: 0, total: 0, alarm: false }],
    ['2', [2, 0, 0], { topCount: 2, total: 2, alarm: false }],
    ['4, all of one', [4, 0, 0], { topCount: 4, total: 4, alarm: false }],
    ['2 and 2', [2, 2, 0], { topCount: 2, total: 4, alarm: false }],
    ['6', [6, 0, 0], { topCount: 6, total: 6, alarm: true }],
    ['4 and 2', [4, 2, 0], { topCount: 4, total: 6, alarm: true }],
    ['2 and 4', [2, 4, 0], { topCount: 4, total: 6, alarm: true }],
    ['2, 2 and 2', [2, 2, 2], { topCount: 2, total: 6, alarm: false }],
    ['4 and 4', [4, 4, 0], { topCount: 4, total: 8, alarm: false }],
    ['4, 2 and 2: half is not more than half', [4, 2, 2], { topCount: 4, total: 8, alarm: false }],
    ['6, 2 and 2', [2, 2, 6], { topCount: 6, total: 10, alarm: true }],
  ] as const)('E07-REQ-46: %s', async (_, eggs, wanted) => {
    const { world, a, b, c, d } = await setUp();
    const pairs = [
      [a, b],
      [c, d],
      [a, c],
    ] as const;
    for (const [at, [one, other]] of pairs.entries()) {
      for (let given = 0; given < (eggs[at] ?? 0); given += 2) await milestone(one, other);
    }

    expect(await topPair(world)).toStrictEqual(wanted);
  });

  it('E07-REQ-46: in either direction it is the same pair, whoever has had the dates', async () => {
    const { world, a, a2, b, c } = await setUp();
    const at = during(1, 2);
    // 4 of A and B, 3 in one direction and 1 in the other, by the two Members of A; and 2 of A and C.
    await granted(a, b, at);
    await granted(a2, b, at);
    await granted(a, b, at);
    await granted(b, a2, at);
    await milestone(c, a, at);

    expect(await topPair(world)).toStrictEqual({ topCount: 4, total: 6, alarm: true });
  });

  it('E07-REQ-46: it is by Families and not by Members', async () => {
    const { world, a, a2, b, c, d } = await setUp();
    await milestone(a, b);
    await milestone(a2, b);
    await milestone(c, d);

    expect(await topPair(world)).toStrictEqual({ topCount: 4, total: 6, alarm: true });
  });

  it('E07-REQ-46: no other origin nor type counts', async () => {
    const { world, a, b } = await setUp();
    const at = during(1, 2);
    await milestone(a, b, at);
    await granted(a, a, at, { origin: 'normal' });
    await granted(a, b, at, { origin: undefined });
    for (const type of [
      'carogotchi.hatched',
      'carogotchi.adopted',
      'interaction.date',
      'friendship.level_up',
    ]) {
      await granted(a, b, at, { type });
    }

    expect(await topPair(world)).toStrictEqual({ topCount: 2, total: 2, alarm: false });
  });

  it('E07-REQ-46: whoever has been retired still counts', async () => {
    const { world, a2, b } = await setUp();
    for (let given = 0; given < 3; given += 1) await milestone(a2, b);
    for (const { id } of [a2, b]) {
      await seedRetirement(id, during(1, 3));
      await update('members', id, { status: 'retired', pin_salt: null, pin_hmac: null });
    }

    for (const week of [1, 5]) {
      expect(await topPair(world, week)).toStrictEqual({ topCount: 6, total: 6, alarm: true });
    }
  });

  it('E07-REQ-46: the query gives each direction by itself, with its count', async () => {
    const { a, a2, b, c } = await setUp();
    const at = during(1, 2);
    await granted(a, b, at);
    await granted(a2, b, at);
    await granted(b, a, at);
    await granted(c, a, at);
    await granted(c, a, during(2, 0));

    const found = await okr4FamilyPairs(createD1Store(testEnv.DB), dayOf(1, 6));

    expect(found).toHaveLength(3);
    expect(found).toEqual(
      expect.arrayContaining([
        { actorFamilyId: a.family_id, ownerFamilyId: b.family_id, eggs: 2 },
        { actorFamilyId: b.family_id, ownerFamilyId: a.family_id, eggs: 1 },
        { actorFamilyId: c.family_id, ownerFamilyId: a.family_id, eggs: 1 },
      ]),
    );
  });
});

describe('up to when (R232)', () => {
  it('E07-REQ-46: each week has those up to its Sunday, and from week 8 on they stop', async () => {
    const { world, a, b } = await setUp();
    for (const at of [
      // Before the game opened: there is no lower limit.
      startOf(1) - 5 * SECOND,
      during(1, 0),
      during(3, 4),
      during(5, 2),
      during(5, 6),
      during(8, 1),
      during(9, 3),
      during(12, 0),
    ]) {
      await granted(a, b, at);
    }
    const read = during(14, 0);

    const found = [];
    for (const week of [1, 2, 3, 4, 5, 7, 8, 9, 10, 13]) {
      const { topCount, total, alarm } = await topPair(world, week, read);
      expect(topCount).toBe(total);
      found.push([week, total, alarm]);
    }

    expect(found).toEqual([
      [1, 2, false],
      [2, 2, false],
      [3, 3, false],
      [4, 3, false],
      [5, 5, false],
      [7, 5, false],
      [8, 6, true],
      [9, 6, true],
      [10, 6, true],
      [13, 6, true],
    ]);
  });

  it.each([1, 5, 8])(
    'E07-REQ-46: the last second of the Sunday of week %i is in it',
    async (week) => {
      const { world, a, b } = await setUp();
      await granted(a, b, endOf(week) - SECOND);
      await granted(a, b, endOf(week));

      expect((await topPair(world, week)).total).toBe(1);
      expect((await topPair(world, week + 1)).total).toBe(week === 8 ? 1 : 2);
    },
  );

  it('E07-REQ-46: the day is that of the egg, and not when it was saved', async () => {
    const { world, a, b } = await setUp();
    await granted(a, b, during(8, 6), { recordedAt: during(9, 1) });

    expect((await topPair(world, 8, during(10, 0))).total).toBe(1);
  });

  it('E07-REQ-46: without a closed week the answer does not change', async () => {
    const { world, a, b } = await setUp();
    await milestone(a, b, during(1, 0));

    expect(await answered(await readMetrics(await world.adminAt(during(1, 3))))).toStrictEqual({
      week: null,
      latestClosedWeek: null,
    });
  });
});

it('E07-REQ-44, E07-REQ-46 (R216, R231): with dates that were really had, and no other figure moves by an egg', async () => {
  const { world, a, a2, b, c } = await setUp();
  const at = during(1, 3);
  const pets = new Map<Person, { id: string }>();
  for (const one of [a, a2, b, c]) {
    pets.set(one, await seedBaby(one.id, { ...ROOMY, last_updated_at: at }));
  }
  const petOf = (one: Person) => pets.get(one) as { id: string };
  const pairs = [
    [a, b],
    [a2, b],
    [c, a],
  ] as const;
  const have = async (one: Person, other: Person) =>
    dated(await sendDate(await phoneAt(at, one, world.codeId), petOf(other).id, petOf(one).id));
  for (const [one, other] of pairs) await seedFriendship(petOf(one), petOf(other), 19);
  await seedFriendship(petOf(b), petOf(c), 5);

  for (const [one, other] of pairs) expect((await have(one, other)).granted).toHaveLength(1);
  // One that gives none.
  expect((await have(b, c)).granted).toEqual([]);

  const found = await readWeek(world, 1);
  expect(found.counters.okr4TopFamilyPair).toStrictEqual({ topCount: 4, total: 6, alarm: true });
  // The dates, and nothing for the eggs: B is active because of its own date, and D is not.
  expect(found.okr3.crossFamilyInteractions).toBe(4);
  expect(found.okr1).toEqual({ activeFamilies: 3, families: 4 });
  expect(found.okr2.constantMembers).toBe(0);
  expect(found.okr4).toEqual({ friendshipEggsHatched: 0 });

  // Bringing one home changes nothing of it.
  const [egg] = await friendshipEggsOf(a.id);
  await adopted(await claimEgg(await phoneAt(at, a, world.codeId), String(egg?.id)));
  expect((await readWeek(world, 1)).counters).toEqual(found.counters);
});

it('E07-REQ-44 (R216): whoever only receives an egg does not make their Family active', async () => {
  const { world, a, b } = await setUp();
  const at = during(1, 3);
  const [mine, theirs] = [
    await seedBaby(a.id, { ...ROOMY, last_updated_at: at }),
    await seedBaby(b.id, { ...ROOMY, last_updated_at: at }),
  ];
  await seedFriendship(mine, theirs, 19);
  await dated(await sendDate(await phoneAt(at, a, world.codeId), theirs.id, mine.id));

  const found = await readWeek(world, 1);

  // The fact of the egg of A names B as its author.
  expect(found.counters.okr4TopFamilyPair.total).toBe(2);
  expect(found.okr1.activeFamilies).toBe(1);
  expect(found.counters.okr3TopMember).toEqual({ topCount: 1, total: 1, alarm: false });
});
