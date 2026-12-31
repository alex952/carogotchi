/**
 * OKR-3: helps, gifts and dates between different Families, and who gives too many (R41 to R43, story 6.2;
 * R110, story 6.3; «Metrics» of CONTRACTS-7.1.md).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedBaby } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { dated, levelUpFacts, seedFriendship, sendDate } from '../support/friendship';
import { seedStack } from '../support/items';
import {
  clanOf,
  dayOf,
  during,
  endOf,
  type MetricsClan,
  phoneAt,
  readWeek,
  seedFact,
  startOf,
} from '../support/metrics';
import { createD1Store, okr3CrossFamily } from '../support/seams';
import { seedRetirement } from '../support/seed';
import { emoted, gifted, helped, seedSick, sendEmote, sendGift, sendHelp } from '../support/social';

beforeEach(resetDatabase);

/** Two Families of four and one of one, all of them active. */
async function threeFamilies() {
  const world = await clanOf(4, 4, 1);
  const [own, other, third] = world.families.map(({ members }) => members);
  if (!own || !other || !third) throw new Error('three Families are needed');
  return { world, own, other, third };
}
type Person = MetricsClan['members'][number];

/** `times` helps of that Member to that owner, on different days of week 1. */
async function helps(actor: Person | undefined, owner: Person | undefined, times: number) {
  if (!actor || !owner) throw new Error('two Members are needed');
  for (let at = 0; at < times; at += 1) {
    await seedFact({ type: 'interaction.help', at: during(1, at % 7), actor, owner });
  }
}

const figuresOf = async (world: MetricsClan, week = 1, at?: number) => {
  const { okr3, counters } = await readWeek(world, week, at);
  return { ...okr3, ...counters.okr3TopMember };
};

describe('what counts', () => {
  it('E06-REQ-50 (R42): helps and gifts between two Families, by whoever gives them', async () => {
    const { world, own, other, third } = await threeFamilies();
    await helps(own[0], other[0], 2);
    await helps(other[1], own[1], 1);
    await seedFact({ type: 'interaction.gift', at: during(1, 2), actor: own[0], owner: third[0] });

    expect(await figuresOf(world)).toEqual({
      crossFamilyInteractions: 4,
      members: 9,
      topCount: 3,
      total: 4,
      alarm: false,
    });
  });

  it('E06-REQ-50 (R42): neither within a Family, nor Emotes, visits, cares or recoveries', async () => {
    const { world, own, other } = await threeFamilies();
    await helps(own[0], own[1], 6);
    await seedFact({ type: 'interaction.gift', at: during(1, 2), actor: own[0], owner: own[1] });
    for (const type of [
      'interaction.emote',
      'visit.made',
      'care.performed',
      'carogotchi.recovered',
      'carogotchi.became_sick',
    ]) {
      await seedFact({ type, at: during(1, 3), actor: own[0], owner: other[0] });
    }

    expect(await figuresOf(world)).toEqual({
      crossFamilyInteractions: 0,
      members: 9,
      topCount: 0,
      total: 0,
      alarm: false,
    });
  });

  it('E06-REQ-50 (R42): two of the same day are two, unlike in the other measures', async () => {
    const { world, own, other } = await threeFamilies();
    for (let sent = 0; sent < 3; sent += 1) {
      await seedFact({
        type: 'interaction.help',
        at: during(1, 4),
        actor: own[0],
        owner: other[0],
      });
    }

    expect(await figuresOf(world)).toMatchObject({ crossFamilyInteractions: 3, topCount: 3 });
  });

  it('E06-REQ-50 (R42): on the seven days of the week, and on none on either side', async () => {
    const { world, own, other } = await threeFamilies();
    const [actor, owner] = [own[0], other[0]];
    for (const at of [
      startOf(2) - 1,
      startOf(2),
      ...[1, 2, 3, 4, 5].map((day) => during(2, day)),
      endOf(2) - 1,
      endOf(2),
    ]) {
      await seedFact({ type: 'interaction.help', at, actor, owner });
    }
    const read = during(4, 0);

    const found = [];
    for (const week of [1, 2, 3]) found.push((await figuresOf(world, week, read)).total);

    expect(found).toEqual([1, 7, 1]);
  });

  it('E06-REQ-50 (R42): the day is that of the help, and not when it was saved', async () => {
    const { world, own, other } = await threeFamilies();
    await seedFact({
      type: 'interaction.help',
      at: endOf(1) - 1,
      recordedAt: endOf(1) + 1000,
      actor: own[0],
      owner: other[0],
    });

    expect(await figuresOf(world, 1, during(3, 0))).toMatchObject({ total: 1 });
    expect(await figuresOf(world, 2, during(3, 0))).toMatchObject({ total: 0 });
  });

  it('E06-REQ-50 (R42, R43): those of somebody retired in the middle of the week, who is not in `members`', async () => {
    const { world, own, other } = await threeFamilies();
    const [gone, helpedOne] = [own[1], other[1]];
    if (!gone || !helpedOne) throw new Error('two Members are needed');
    await helps(gone, other[0], 2);
    // To one whose owner is retired since.
    await helps(own[2], helpedOne, 1);
    for (const { id } of [gone, helpedOne]) await seedRetirement(id, during(1, 3));

    const found = await readWeek(world, 1);

    expect(found.okr3).toEqual({ crossFamilyInteractions: 3, members: 7 });
    expect(found.counters.okr3TopMember).toEqual({ topCount: 2, total: 3, alarm: false });
    expect(found.okr3.members, 'the same as in OKR-2').toBe(found.okr2.members);
  });
});

describe('the alarm', () => {
  it.each([
    ['2 of 4', [2, 1, 1], false],
    ['4 of 4', [4], false],
    ['2 of 5', [2, 1, 1, 1], false],
    ['3 of 5', [3, 1, 1], true],
    ['5 of 5', [5], true],
    ['3 of 6', [3, 2, 1], true],
    ['4 of 10', [4, 3, 2, 1], false],
    ['3 of 7', [3, 2, 2], true],
    ['2 of 6', [2, 2, 2], false],
    ['nobody', [], false],
  ] as const)('E06-REQ-51 (R43): %s', async (_, given, alarm) => {
    const { world, own, other } = await threeFamilies();
    // One after another of both Families, so that the highest is not the first that is read.
    const people = [own[3], other[2], own[0], other[0]].slice(0, given.length).reverse();
    for (const [at, times] of given.entries()) {
      const actor = people[at];
      await helps(actor, actor?.family_id === own[0]?.family_id ? other[1] : own[1], times);
    }

    const total = given.reduce<number>((sum, one) => sum + one, 0);
    expect(await figuresOf(world)).toEqual({
      crossFamilyInteractions: total,
      members: 9,
      topCount: Math.max(0, ...given),
      total,
      alarm,
    });
  });
});

it('E06-REQ-50 (R42): the query gives one row for each author, and nobody else', async () => {
  const { own, other } = await threeFamilies();
  await helps(own[0], other[0], 2);
  await helps(other[0], own[0], 1);
  await helps(own[1], own[0], 3);
  const week = {
    number: 1,
    days: [0, 1, 2, 3, 4, 5, 6].map((day) => dayOf(1, day)),
    start: startOf(1),
    end: endOf(1),
  };

  const found = await okr3CrossFamily(createD1Store(testEnv.DB), week);

  expect(found.map(({ memberId, interactions }) => [memberId, interactions]).sort()).toEqual(
    [
      [own[0]?.id, 2],
      [other[0]?.id, 1],
    ].sort(),
  );
});

it('E06-REQ-45, E06-REQ-50: a help that was really given counts for its week', async () => {
  const { world, own, other } = await threeFamilies();
  const at = during(1, 3);
  const actor = own[0];
  if (!actor || !other[0] || !own[1]) throw new Error('three Members are needed');
  const [far, near] = [
    await seedSick(other[0].id, { last_updated_at: at }),
    await seedSick(own[1].id, { last_updated_at: at }),
  ];
  const phone = await phoneAt(at, actor, world.codeId);
  await helped(await sendHelp(phone, far.id));
  await helped(await sendHelp(phone, near.id));

  const found = await readWeek(world, 1);

  expect(found.okr3).toEqual({ crossFamilyInteractions: 1, members: 9 });
  expect(found.okr1.activeFamilies, 'a help makes a Family active').toBe(1);
});

describe('gifts and Emotes that were really made (R110)', () => {
  it.each(['baya', 'tirita', 'pelota'])(
    'E06-REQ-72, E06-REQ-87: a `%s` counts between two Families, and not within one',
    async (itemId) => {
      const { world, own, other } = await threeFamilies();
      const at = during(1, 3);
      const [giver, brother, cousin, far] = [own[0], own[1], own[2], other[0]];
      if (!giver || !brother || !cousin || !far) throw new Error('four Members are needed');
      for (const { id } of [giver, brother]) await seedStack(id, itemId, 1);
      const [theirs, near] = [
        await seedSick(far.id, { last_updated_at: at }),
        await seedSick(cousin.id, { last_updated_at: at }),
      ];

      await gifted(await sendGift(await phoneAt(at, giver, world.codeId), theirs.id, itemId));
      await gifted(await sendGift(await phoneAt(at, brother, world.codeId), near.id, itemId));

      expect(await figuresOf(world)).toMatchObject({
        crossFamilyInteractions: 1,
        topCount: 1,
        total: 1,
      });
      // Of whoever gives, and not of the owner.
      expect((await readWeek(world, 1)).okr1.activeFamilies).toBe(1);
    },
  );

  it('E06-REQ-87: no Emote counts, though it makes the Family of who sends it active', async () => {
    const { world, own, other } = await threeFamilies();
    const at = during(1, 3);
    const actor = own[0];
    if (!actor || !other[0]) throw new Error('two Members are needed');
    const pet = await seedSick(other[0].id, { last_updated_at: at });
    const phone = await phoneAt(at, actor, world.codeId);
    for (let sent = 0; sent < 5; sent += 1) await emoted(await sendEmote(phone, pet.id));

    expect(await figuresOf(world)).toMatchObject({ crossFamilyInteractions: 0, topCount: 0 });
    expect((await readWeek(world, 1)).okr1.activeFamilies).toBe(1);
  });
});

describe('dates', () => {
  it('E07-REQ-20: count between two Families, by whoever goes, with the helps and the gifts', async () => {
    const { world, own, other, third } = await threeFamilies();
    await helps(own[0], other[0], 1);
    for (const [actor, owner, day] of [
      [own[0], other[0], 1],
      [own[0], third[0], 2],
      [other[1], own[0], 2],
    ] as const) {
      await seedFact({ type: 'interaction.date', at: during(1, day), actor, owner });
    }

    expect(await figuresOf(world)).toEqual({
      crossFamilyInteractions: 4,
      members: 9,
      topCount: 3,
      total: 4,
      alarm: false,
    });
  });

  it('E07-REQ-20: none within a Family, and a heart counts for nothing', async () => {
    const { world, own, other } = await threeFamilies();
    for (let day = 0; day < 6; day += 1) {
      const at = during(1, day);
      await seedFact({ type: 'interaction.date', at, actor: own[0], owner: own[1] });
      await seedFact({ type: 'friendship.level_up', at, actor: own[0], owner: other[0] });
    }

    expect(await figuresOf(world)).toEqual({
      crossFamilyInteractions: 0,
      members: 9,
      topCount: 0,
      total: 0,
      alarm: false,
    });
    // The control: one of the same week, between two Families.
    await seedFact({ type: 'interaction.date', at: during(1, 6), actor: own[0], owner: other[0] });
    expect(await figuresOf(world)).toMatchObject({ crossFamilyInteractions: 1, total: 1 });
  });

  it('E07-REQ-20: five of one Member set the alarm off, and only those of its week count', async () => {
    const { world, own, other } = await threeFamilies();
    const [actor, owner] = [own[0], other[0]];
    for (const at of [startOf(2) - 1, startOf(2), during(2, 2), during(2, 3), during(2, 4)]) {
      await seedFact({ type: 'interaction.date', at, actor, owner });
    }
    await seedFact({ type: 'interaction.date', at: endOf(2) - 1, actor, owner });
    await seedFact({ type: 'interaction.date', at: endOf(2), actor, owner });
    const read = during(4, 0);

    expect(await figuresOf(world, 1, read)).toMatchObject({ total: 1, alarm: false });
    expect(await figuresOf(world, 2, read)).toMatchObject({ topCount: 5, total: 5, alarm: true });
    expect(await figuresOf(world, 3, read)).toMatchObject({ total: 1, alarm: false });
  });

  it('E07-REQ-20, E07-REQ-32: really had: between Families, and not within one', async () => {
    const { world, own, other } = await threeFamilies();
    const at = during(1, 3);
    const [goer, brother, cousin, far] = [own[0], own[1], own[2], other[0]];
    if (!goer || !brother || !cousin || !far) throw new Error('four Members are needed');
    const seed = { happiness: 2000, last_updated_at: at };
    const [mine, his, near, theirs] = [
      await seedBaby(goer.id, seed),
      await seedBaby(brother.id, seed),
      await seedBaby(cousin.id, seed),
      await seedBaby(far.id, seed),
    ];
    // Both fill a heart too.
    await seedFriendship(mine, theirs, 3);
    await seedFriendship(his, near, 3, { cross_family: 0 });

    await dated(await sendDate(await phoneAt(at, goer, world.codeId), theirs.id, mine.id));
    await dated(await sendDate(await phoneAt(at, brother, world.codeId), near.id, his.id));

    expect(await levelUpFacts()).toHaveLength(2);
    expect(await figuresOf(world)).toMatchObject({
      crossFamilyInteractions: 1,
      topCount: 1,
      total: 1,
    });
    // Of whoever goes, and not of the owner of the visited one (R160).
    expect((await readWeek(world, 1)).okr1.activeFamilies).toBe(1);
  });
});
