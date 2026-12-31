/**
 * The eggs of friendship with other figures in the content, or with a retired Species (R204, R207, R208
 * and R212 of CONTRACTS-7.2.md). The content does not change while the app runs, so here each test loads
 * the app after replacing it.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';

interface Changes {
  /** Over those of `friendship.json`. */
  readonly figures?: { readonly firstEggAt?: number; readonly eggEvery?: number };
  /** Which of those of friendship is retired, by its place among them. */
  readonly retired?: number;
}

/** The app and the steps of the tests, all of them with that content. */
async function withContent({ figures = {}, retired }: Changes) {
  vi.resetModules();
  const change = <One extends { id: string; origin: string }>(all: readonly One[]) => {
    const ofFriendship = all.filter(({ origin }) => origin === 'friendship');
    const gone = retired === undefined ? undefined : ofFriendship[retired]?.id;
    return all.map((one) => (one.id === gone ? { ...one, retired: true } : one));
  };
  vi.doMock('@caromagotchi/content/species', async () => {
    const content = await vi.importActual<typeof import('@caromagotchi/content/species')>(
      '@caromagotchi/content/species',
    );
    const species = change(content.species);
    return {
      ...content,
      species,
      findSpecies: (id: string) => species.find((one) => one.id === id),
    };
  });
  vi.doMock('@caromagotchi/content/data', async () => {
    const content = await vi.importActual<typeof import('@caromagotchi/content/data')>(
      '@caromagotchi/content/data',
    );
    const species = change(content.species);
    return {
      ...content,
      friendship: { ...content.friendship, ...figures },
      species,
      speciesById: (id: string) => species.find((one) => one.id === id),
    };
  });
  const content = await import('@caromagotchi/content/data');
  const steps = {
    ...(await import('../support/friendship')),
    ...(await import('../support/carogotchis')),
    ...(await import('../collection/setup')),
    ...(await import('../support/inspect')),
    ...(await import('../support/database')),
  };
  expect(content.friendship, 'control').toMatchObject(figures);
  await steps.resetDatabase();
  return steps;
}
type Steps = Awaited<ReturnType<typeof withContent>>;

afterAll(() => {
  vi.doUnmock('@caromagotchi/content/species');
  vi.doUnmock('@caromagotchi/content/data');
  vi.resetModules();
});

/** The dates of that pair, one a day, with both as on the first day. */
async function datesOn(
  { update, clockOf, sendDate, dated, NOW, DAY }: Steps,
  { mine, pet, phone }: Awaited<ReturnType<Steps['neighbours']>>,
  days: number,
) {
  const answers = [];
  for (let day = 0; day < days; day += 1) {
    for (const row of [mine, pet]) {
      const { id, version: _, ...asSeeded } = row;
      await update('carogotchis', id, { ...asSeeded, last_updated_at: NOW + day * DAY });
    }
    answers.push(await dated(await sendDate(clockOf(phone, day * DAY), pet.id, mine.id)));
  }
  return answers;
}

const milestonesIn = (all: readonly Record<string, unknown>[]) =>
  all.map(({ grant_key: key }) => Number(String(key).split(':')[2])).sort((a, b) => a - b);

describe('with `firstEggAt` and `eggEvery` at 10', () => {
  const TENS = { figures: { firstEggAt: 10, eggEvery: 10 } };

  it('E07-REQ-35, E07-REQ-38, E07-REQ-54 (R204): from 48 with one given, six dates give the milestones 2 to 6, one each at most', async () => {
    const steps = await withContent(TENS);
    const context = await steps.neighbours();
    const { world, mine, pet } = context;
    const row = await steps.seedFriendship(mine, pet, 48, { milestones_granted: 1 });

    const seen: unknown[] = [];
    // One at a time, to look at the row after each one.
    const phone = context.phone;
    for (let day = 0; day < 6; day += 1) {
      for (const one of [mine, pet]) {
        const { id, version: _, ...asSeeded } = one;
        await steps.update('carogotchis', id, {
          ...asSeeded,
          last_updated_at: steps.NOW + day * steps.DAY,
        });
      }
      const before = (await steps.friendshipEggs()).length;
      const { friendship, granted } = await steps.dated(
        await steps.sendDate(steps.clockOf(phone, day * steps.DAY), pet.id, mine.id),
      );
      const [{ milestones_granted: given } = {}] = await steps.friendships();
      const more = (await steps.friendshipEggs()).length - before;
      seen.push([friendship.points, granted.length, more, given, friendship.nextEggAt]);
    }

    expect(seen).toEqual([
      [50, 1, 2, 2, 60],
      [52, 1, 2, 3, 60],
      [54, 1, 2, 4, 60],
      [56, 1, 2, 5, 60],
      [58, 0, 0, 5, 60],
      [60, 1, 2, 6, 70],
    ]);
    for (const { id } of [world.kid, world.other]) {
      const eggs = await steps.friendshipEggsOf(id);
      expect(eggs.map((egg) => egg.grant_key).sort()).toEqual(
        [2, 3, 4, 5, 6].map((milestone) => `friendship:${row.id}:${milestone}:${id}`),
      );
    }
    const facts = (await steps.eggFacts()) as { payload: { milestone: number } }[];
    expect(facts.map(({ payload }) => payload.milestone)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  });

  it('E07-REQ-37 (R205): within a Family, still none', async () => {
    const steps = await withContent(TENS);
    const { world, mine, phone } = await steps.neighbours();
    const cousin = await steps.seedBaby(world.tutor.id, steps.ROOMY);
    await steps.seedFriendship(mine, cousin, 48, { cross_family: 0 });

    const { granted } = await steps.dated(await steps.sendDate(phone, cousin.id, mine.id));

    expect(granted).toEqual([]);
    expect(await steps.friendshipEggs()).toEqual([]);
    expect(await steps.friendships()).toMatchObject([{ points: 50, milestones_granted: 0 }]);
  });
});

describe('with a `firstEggAt` of 2', () => {
  const AT_ONCE = { figures: { firstEggAt: 2, eggEvery: 30 } };

  it('E07-REQ-35, E07-REQ-36 (R212): the first date of a pair gives the milestone 1, with the id of its row', async () => {
    const steps = await withContent(AT_ONCE);
    const { world, mine, pet, phone } = await steps.neighbours();

    const { granted, friendship } = await steps.dated(await steps.sendDate(phone, pet.id, mine.id));

    expect(friendship).toMatchObject({ points: 2, nextEggAt: 32 });
    expect(granted).toHaveLength(1);
    const [row] = await steps.friendships();
    expect(row).toMatchObject({ points: 2, milestones_granted: 1, version: 1 });
    const milestone = steps.milestoneOf({
      friendshipId: row?.id,
      number: 1,
      actor: { member: world.kid, pet: mine },
      other: { member: world.other, pet },
    });
    const eggs = await steps.friendshipEggs();
    expect(eggs).toHaveLength(2);
    expect(eggs).toEqual(expect.arrayContaining(milestone.grants));
    expect(await steps.eggFacts()).toStrictEqual(milestone.facts);
  });

  it('E07-REQ-35 (R203, R212): with one that is sad it is 1 point, and none is given yet', async () => {
    const steps = await withContent(AT_ONCE);
    const { mine, pet, phone } = await steps.neighbours({}, { wellbeing: 'sick' });

    expect((await steps.dated(await steps.sendDate(phone, pet.id, mine.id))).granted).toEqual([]);

    expect(await steps.friendships()).toMatchObject([{ points: 1, milestones_granted: 0 }]);
  });

  it('E07-REQ-47 (R212, R221): the first date from both sides: two eggs and not four', async () => {
    const steps = await withContent(AT_ONCE);
    const { mine, pet, phone, phoneOf } = await steps.neighbours();
    const own = await phoneOf('other');
    const slow = steps.overtaken(phone, async () =>
      steps.dated(await steps.sendDate(own, mine.id, pet.id)),
    );

    const { granted } = await steps.dated(await steps.sendDate(slow.phone, pet.id, mine.id));

    expect(slow.guardedBatches()).toBe(2);
    expect(granted).toEqual([]);
    const [row] = await steps.friendships();
    expect(row).toMatchObject({ points: 4, milestones_granted: 1, version: 2 });
    const eggs = await steps.friendshipEggs();
    expect(eggs).toHaveLength(2);
    // Those of the first attempt were of a row that was never saved.
    for (const { grant_key: key } of eggs) expect(key).toContain(`friendship:${row?.id}:1:`);
  });
});

describe('the thresholds go up', () => {
  it('E07-REQ-38 (R207): nothing is taken back, and there is no egg until it is passed again', async () => {
    const steps = await withContent({ figures: { firstEggAt: 60, eggEvery: 4 } });
    const context = await steps.neighbours();
    const { world, mine, pet } = context;
    // Its two eggs were given with the figures of before.
    const row = await steps.seedFriendship(mine, pet, 56, { milestones_granted: 2 });
    for (const { id } of [world.kid, world.other]) {
      for (const milestone of [1, 2]) {
        await steps.seedPendingEgg(id, {
          grant_key: `friendship:${row.id}:${milestone}:${id}`,
          reason: 'friendship',
        });
      }
    }
    const old = await steps.friendshipEggs();

    const answers = await datesOn(steps, context, 6);

    // With 60 it has reached 1, with 64, 2 and with 68, 3: only that is over the 2 that were given.
    expect(
      answers.map(({ friendship, granted }) => [
        friendship.points,
        friendship.nextEggAt,
        granted.length,
      ]),
    ).toEqual([
      [58, 60, 0],
      [60, 64, 0],
      [62, 64, 0],
      [64, 68, 0],
      [66, 68, 0],
      [68, 72, 1],
    ]);
    const eggs = await steps.friendshipEggs();
    expect(eggs).toEqual(expect.arrayContaining(old));
    expect(milestonesIn(eggs)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(await steps.friendships()).toMatchObject([{ points: 68, milestones_granted: 3 }]);
  });
});

describe('a Species of friendship that is retired', () => {
  it.each([0, 1])(
    'E07-REQ-39 (R208): it comes out no more, whoever has what (that of the place %i)',
    async (retired) => {
      const steps = await withContent({ retired });
      const { species } = await import('@caromagotchi/content/data');
      const gone = species.find((one) => one.origin === 'friendship' && one.retired)?.id as string;
      const [left] = steps.FRIENDSHIP_SPECIES as [string];
      expect([steps.FRIENDSHIP_SPECIES.length, left === gone], 'control').toEqual([1, false]);

      for (const held of [[], [gone], [left], [gone, left]]) {
        for (const seed of [0, 1]) {
          await steps.resetDatabase();
          const { world, mine, pet, phone } = await steps.neighbours();
          await steps.seedFriendship(mine, pet, 19);
          for (const { id } of [world.kid, world.other]) {
            for (const species_id of held) await steps.seedAdult(id, { species_id });
          }
          phone.app.seed.value = seed;

          await steps.dated(await steps.sendDate(phone, pet.id, mine.id));

          expect(
            (await steps.friendshipEggs()).map((egg) => egg.content_id),
            `with ${held.length}, seed ${seed}`,
          ).toEqual([left, left]);
        }
      }
    },
  );
});
