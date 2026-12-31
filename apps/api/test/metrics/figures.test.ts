/** OKR-1 and OKR-2: active Families and Members who took care on 3 days or more. */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import {
  clanOf,
  dayOf,
  during,
  endOf,
  readWeek,
  seedCareOn,
  seedFact,
  startOf,
} from '../support/metrics';
import { seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const INTERACTIONS = [
  'interaction.help',
  'interaction.gift',
  'interaction.emote',
  'interaction.date',
];

const OTHER_TYPES = [
  'carogotchi.hatched',
  'carogotchi.recovered',
  'carogotchi.evolved',
  'carogotchi.became_sad',
  'carogotchi.became_sick',
];

describe('a week with 4 Families and 30 Members', () => {
  it('E02-REQ-126, E02-REQ-127, E02-REQ-131: 3 of 4 Families and 12 of 30 Members', async () => {
    const world = await clanOf(8, 8, 7, 7);
    const [first, second, third, quiet] = world.families.map(({ members }) => members);
    if (!first || !second || !third || !quiet) throw new Error('four Families are needed');
    const constant = [...first.slice(0, 5), ...second.slice(0, 4), ...third.slice(0, 3)];
    for (const [index, member] of constant.entries()) {
      await seedCareOn(member, 2, index % 2 ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6]);
    }
    // Two days, one of them with three cares.
    for (const member of [first[5], second[4], third[3]]) {
      if (!member) throw new Error('a Member is missing');
      await seedCareOn(member, 2, [1, 1, 1, 5]);
    }
    // The fourth Family: nothing of hers counts.
    const [one, two, three] = quiet;
    if (!one || !two || !three) throw new Error('three Members are needed');
    for (const type of OTHER_TYPES) await seedFact({ type, at: during(2, 2), actor: one });
    await seedCareOn(two, 1, [0, 1, 2]);
    await seedCareOn(three, 3, [0, 1, 2]);
    await seedFact({ type: 'interaction.help', at: during(2, 2), actor: first[0], owner: one });

    const found = await readWeek(world, 2);

    expect(found).toStrictEqual({
      week: 2,
      latestClosedWeek: 2,
      firstDay: dayOf(2, 0),
      lastDay: dayOf(2, 6),
      okr1: { activeFamilies: 3, families: 4 },
      okr2: { constantMembers: 12, members: 30 },
      counters: {
        okr1SingleMemberFamilies: { count: 0, activeFamilies: 3, alarm: false },
        okr2LongSick: { count: 0, carogotchis: 0, alarm: false },
        okr3TopMember: { topCount: 1, total: 1, alarm: false },
        okr4TopFamilyPair: { topCount: 0, total: 0, alarm: false },
      },
      okr3: { crossFamilyInteractions: 1, members: 30 },
      okr4: { friendshipEggsHatched: 0 },
    });
  });
});

describe('what makes a Family active', () => {
  it.each(['care.performed', ...INTERACTIONS])(
    'E02-REQ-126: one «%s» is enough, for the Family of who acts',
    async (type) => {
      const world = await clanOf(1, 1);
      const [actor, owner] = world.members;
      if (!actor || !owner) throw new Error('two Members are needed');
      await seedFact({ type, at: during(1, 3), actor, owner });

      const found = await readWeek(world, 1);

      expect(found.okr1).toEqual({ activeFamilies: 1, families: 2 });
      expect(found.counters.okr1SingleMemberFamilies).toMatchObject({ count: 1 });
    },
  );

  it.each(OTHER_TYPES)('E02-REQ-126: «%s» is not', async (type) => {
    const world = await clanOf(1);
    await seedFact({ type, at: during(1, 3), actor: world.admin });

    expect((await readWeek(world, 1)).okr1).toEqual({ activeFamilies: 0, families: 1 });
  });

  it('E02-REQ-127: interactions on three days are no care', async () => {
    const world = await clanOf(1);
    for (const [index, type] of INTERACTIONS.entries()) {
      await seedFact({ type, at: during(1, index), actor: world.admin });
    }

    expect((await readWeek(world, 1)).okr2).toEqual({ constantMembers: 0, members: 1 });
  });

  it('E02-REQ-126, E02-REQ-127: the day of a fact is when it happened, not when it was saved', async () => {
    const world = await clanOf(1);
    const actor = world.admin;
    // Saved in week 2, of the Sunday of week 1.
    await seedFact({ type: 'care.performed', at: endOf(1) - 1, recordedAt: endOf(1) + 1, actor });

    expect((await readWeek(world, 1)).okr1.activeFamilies).toBe(1);
    expect((await readWeek(world, 2)).okr1.activeFamilies).toBe(0);
  });

  it('E02-REQ-126: a Family without any Member, or with all retired, is not counted', async () => {
    const world = await clanOf(1, 0, 1);
    const gone = world.families[2]?.members[0];
    if (!gone) throw new Error('a Member is needed');
    await seedCareOn(gone, 1, [0, 1, 2]);
    await seedRetirement(gone.id, during(1, 4));

    const found = await readWeek(world, 1);

    expect(found.okr1).toEqual({ activeFamilies: 0, families: 1 });
    expect(found.okr2).toEqual({ constantMembers: 0, members: 1 });
  });

  it('E02-REQ-126, E02-REQ-127: who acted and was retired before the end counts for their Family only', async () => {
    const world = await clanOf(1, 2);
    const gone = world.families[1]?.members[0];
    if (!gone) throw new Error('a Member is needed');
    await seedCareOn(gone, 1, [0, 1, 2]);
    await seedRetirement(gone.id, startOf(1) + 4 * 86_400_000);

    const found = await readWeek(world, 1);

    expect(found.okr1).toEqual({ activeFamilies: 1, families: 2 });
    expect(found.okr2).toEqual({ constantMembers: 0, members: 2 });
    expect(found.counters.okr1SingleMemberFamilies).toEqual({
      count: 1,
      activeFamilies: 1,
      alarm: true,
    });
  });
});
