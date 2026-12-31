import { friendship as rules } from '@caromagotchi/content/data';
import { nextSeed } from '@caromagotchi/rules/pick';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clockOf,
  DAY,
  eggFacts,
  HOME_MAX,
  overtaken,
  recorded,
  setUp,
  tableOf,
} from '../../../test/collection/setup';
import {
  adopt,
  claimEgg,
  hatch,
  listMine,
  newCommandId,
  SPECIES,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import {
  dated,
  everythingKept,
  FRIENDSHIP_SPECIES,
  friendshipEggsOf,
  friendshipSpecies,
  friendships,
  seedFriendship,
  sendDate,
} from '../../../test/support/friendship';
import { onlyRow, rowById, rows, update } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';

// The eggs that a date gives, how it saves them and its races. The acceptance tests are in
// `test/friendship`.

beforeEach(resetDatabase);

const TODAY = '2026-01-15';
/** Well, and with room for the happiness of two dates. */
const fine = { food: 5000, hygiene: 5000, happiness: 2000, energy: 5000 } as const;
/** Sad because of its food, whatever a date does. */
const sad = { ...fine, food: 100, wellbeing: 'sad', sad_since: TEST_NOW } as const;
const [first, second] = FRIENDSHIP_SPECIES as [string, string];

/** The kid and somebody of another Family, with one each and as many points as the test says. */
async function pairWith(points: number, changes = {}, state: typeof fine | typeof sad = fine) {
  const setup = await setUp();
  const { kid, other } = setup.world;
  const own = await seedBaby(kid.id, state);
  const visited = await seedBaby(other.id, state);
  const row = await seedFriendship(own, visited, points, changes);
  const phone = await setup.phoneOf('kid');
  const theirs = await setup.phoneOf('other');
  return {
    ...setup,
    kid,
    other,
    own,
    visited,
    row,
    phone,
    theirs,
    go: (from = phone, commandId?: string) => sendDate(from, visited.id, own.id, { commandId }),
    /** The date of the other owner, with the same two. */
    goBack: () => sendDate(theirs, own.id, visited.id),
  };
}

const codeOf = async (response: Response) =>
  (await response.json<{ error?: { code: string } }>()).error?.code;
const speciesOf = async (memberId: string) =>
  (await friendshipEggsOf(memberId)).map(({ content_id }) => content_id);
/** How many eggs each of the two has been given. */
const eggsOfBoth = async (...memberIds: string[]) =>
  Promise.all(memberIds.map(async (id) => (await friendshipEggsOf(id)).length));

describe('when there is an egg', () => {
  it.each([
    ['18 and sad', 18, 0, sad, 19, null],
    ['18 and well', 18, 0, fine, 20, 1],
    ['19 and sad', 19, 0, sad, 20, 1],
    ['19 and well', 19, 0, fine, 21, 1],
    ['21 with the first one', 21, 1, fine, 23, null],
    ['48 with the first one', 48, 1, fine, 50, 2],
    ['49 with the first one, and sad', 49, 1, sad, 50, 2],
    ['30 without any', 30, 0, fine, 32, 1],
    ['56 without any: one, and not two', 56, 0, fine, 58, 1],
    ['20 with more than were reached', 20, 2, fine, 22, null],
  ] as const)('R203, R204, R207: %s', async (_name, points, had, state, after, milestone) => {
    const { kid, other, row, go } = await pairWith(points, { milestones_granted: had }, state);

    const { friendship, granted } = await dated(await go());

    expect(friendship.points).toBe(after);
    expect(granted).toHaveLength(milestone === null ? 0 : 1);
    expect(await onlyRow('friendships')).toMatchObject({ milestones_granted: milestone ?? had });
    for (const { id } of [kid, other]) {
      expect((await friendshipEggsOf(id)).map(({ grant_key }) => grant_key)).toEqual(
        milestone === null ? [] : [`friendship:${row.id}:${milestone}:${id}`],
      );
    }
  });

  it('R204: what is overdue comes one by one, whoever has the date', async () => {
    const { kid, other, phoneOf, own, visited, clock } = await pairWith(80, {
      milestones_granted: 0,
    });
    const counts = [];
    for (const who of ['kid', 'other', 'kid', 'other'] as const) {
      const [id, withId] = who === 'kid' ? [visited.id, own.id] : [own.id, visited.id];
      await dated(await sendDate(await phoneOf(who), id, withId));
      counts.push(await eggsOfBoth(kid.id, other.id));
      if (who === 'other') clock.advance(DAY);
    }
    expect(counts).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [3, 3],
    ]);
    expect(await onlyRow('friendships')).toMatchObject({ points: 86, milestones_granted: 3 });
  });

  it.each([19, 48, 100])('R205: never within a Family, from %i points', async (points) => {
    const { world, phoneOf } = await setUp();
    const own = await seedBaby(world.kid.id, fine);
    const sibling = await seedBaby(world.tutor.id, fine);
    await seedFriendship(own, sibling, points, { cross_family: 0 });

    const answer = await dated(await sendDate(await phoneOf('kid'), sibling.id, own.id));

    expect(answer).toMatchObject({ granted: [], friendship: { points: points + 2 } });
    expect(await onlyRow('friendships')).toMatchObject({ milestones_granted: 0 });
    expect(await eggFacts()).toEqual([]);
  });

  it('R206, R216, R217: with both houses full, and nothing of either changes but what R161 says', async () => {
    const { kid, other, own, visited, go } = await pairWith(19);
    for (const { id } of [kid, other]) {
      for (let home = 1; home < HOME_MAX; home += 1) await seedCarogotchi(id);
    }
    await seedUsage(kid.id, 400);
    const before = await everythingKept();

    expect((await dated(await go())).granted).toHaveLength(1);

    const after = await everythingKept();
    const { members, streaks } = after;
    expect({ members, streaks }).toEqual({ members: before.members, streaks: before.streaks });
    const untouched = (all: typeof after) =>
      all.carogotchis.filter(({ id }) => id !== own.id && id !== visited.id);
    expect(untouched(after)).toEqual(untouched(before));
    const old = new Set(before.grants.map(({ id }) => id));
    expect(after.grants.filter(({ id }) => old.has(id))).toEqual(before.grants);
    expect(after.grants).toHaveLength(before.grants.length + 2);
  });
});

describe('what it saves', () => {
  it('R211 to R215, R218: one batch in its order, with both rows and both facts crossed', async () => {
    const { world, kid, other, own, visited, row, phone, go } = await pairWith(19, { version: 4 });
    const lived = TEST_NOW + 7;
    await update('carogotchis', visited.id, { last_updated_at: lived });
    const { phone: watched, batches } = recorded(phone);

    const { granted, friendship } = await dated(await go(watched));

    expect(friendship).toMatchObject({ level: 5, points: 21, leveledUp: true, nextEggAt: 50 });
    expect(batches).toHaveLength(1);
    const [batch] = batches;
    expect(batch?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'memberActive', memberId: other.id },
      { name: 'versionIs', table: 'carogotchis', id: own.id, version: 1 },
      { name: 'versionIs', table: 'carogotchis', id: visited.id, version: 1 },
      { name: 'versionIs', table: 'friendships', id: row.id, version: 4 },
      { name: 'usageBelow', memberId: kid.id, usageType: 'date', clanDay: TODAY, max: 1 },
    ]);
    expect(batch?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'carogotchis',
      'friendships',
      'grants',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(batch?.statements.slice(3, 5).map(({ params }) => params[2])).toEqual([
      kid.id,
      other.id,
    ]);
    expect(batch?.facts?.map(({ type }) => type)).toEqual([
      'interaction.date',
      'friendship.level_up',
      'egg.granted',
      'egg.granted',
    ]);

    const [mine, ...others] = await friendshipEggsOf(kid.id);
    const [theirs, ...more] = await friendshipEggsOf(other.id);
    expect([...others, ...more]).toEqual([]);
    const common = {
      id: expect.any(String),
      kind: 'egg',
      reason: 'friendship',
      status: 'pending',
      carogotchi_id: null,
      delivered_at: null,
      clan_day: TODAY,
      created_at: TEST_NOW,
      version: 1,
    };
    const [ofKid, ofOther] = [friendshipSpecies(0), friendshipSpecies(nextSeed(0))];
    const keyOf = (memberId: string) => `friendship:${row.id}:1:${memberId}`;
    expect(mine).toEqual({
      ...common,
      member_id: kid.id,
      content_id: ofKid,
      grant_key: keyOf(kid.id),
    });
    expect(theirs).toEqual({
      ...common,
      member_id: other.id,
      content_id: ofOther,
      grant_key: keyOf(other.id),
    });
    expect(granted).toEqual([
      { kind: 'egg', grantId: mine?.id, speciesId: ofKid, reason: 'friendship' },
    ]);

    const fact = {
      carogotchi_id: null,
      other_carogotchi_id: null,
      origin: 'friendship',
      occurred_at: lived,
      recorded_at: TEST_NOW,
    };
    const ofPair = { reason: 'friendship', friendshipId: row.id, milestone: 1 };
    const { familyA, familyB } = world;
    expect(await eggFacts()).toMatchObject([
      {
        ...fact,
        owner_member_id: kid.id,
        owner_family_id: familyA.id,
        actor_member_id: other.id,
        actor_family_id: familyB.id,
      },
      {
        ...fact,
        owner_member_id: other.id,
        owner_family_id: familyB.id,
        actor_member_id: kid.id,
        actor_family_id: familyA.id,
      },
    ]);
    expect((await eggFacts()).map(({ payload }) => payload)).toEqual([
      { ...ofPair, speciesId: ofKid, ownCarogotchiId: own.id, otherCarogotchiId: visited.id },
      { ...ofPair, speciesId: ofOther, ownCarogotchiId: visited.id, otherCarogotchiId: own.id },
    ]);
    expect(await onlyRow('friendships')).toEqual({
      ...row,
      points: 21,
      level: 5,
      milestones_granted: 1,
      last_date_at: TEST_NOW,
      version: 5,
    });
  });

  it('R219: the same command, ten times at once and days later, once the egg is at home', async () => {
    const { kid, other, phone, go } = await pairWith(19);
    const commandId = newCommandId();

    const answers = await Promise.all(
      Array.from({ length: 10 }, async () => (await go(phone, commandId)).text()),
    );
    const { granted } = JSON.parse(String(answers[0]));
    expect(granted).toHaveLength(1);
    expect((await claimEgg(phone, granted[0].grantId)).status).toBe(201);
    answers.push(await (await go(clockOf(phone, 3 * DAY), commandId)).text());

    expect(new Set(answers).size).toBe(1);
    expect(await eggsOfBoth(kid.id, other.id)).toEqual([1, 1]);
    expect(await eggFacts()).toHaveLength(2);
  });

  it('R220: a date over the limit grants nothing and leaves the pair at 19', async () => {
    const { kid, go } = await pairWith(19);
    await seedUsage(kid.id, 1, TEST_NOW, 'date');
    const before = await everythingKept();

    expect(await codeOf(await go())).toBe('daily_limit_reached');

    expect(await everythingKept()).toEqual(before);
  });
});

describe('which Species', () => {
  it.each([0, 1, 2, 7, 4294967295])('R209, R210: the seed %i, without any', async (seed) => {
    const { kid, other, phone, go } = await pairWith(19);
    phone.app.seed.value = seed;

    await dated(await go());

    const drawn = [await speciesOf(kid.id), await speciesOf(other.id)];
    expect(drawn).toEqual([[friendshipSpecies(seed)], [friendshipSpecies(nextSeed(seed))]]);
    expect(new Set(drawn.flat()).size).toBe(2);
  });

  const ways: readonly [string, (memberId: string, species_id: string) => Promise<unknown>][] = [
    ['a baby at home', (id, species_id) => seedBaby(id, { species_id })],
    ['an adult at home', (id, species_id) => seedAdult(id, { species_id })],
    ['one that rests', (id, species_id) => seedResting(id, TEST_NOW, { species_id })],
    ['an egg at home', (id, species_id) => seedCarogotchi(id, { species_id })],
    ['an egg that waits', (id, content_id) => seedPendingEgg(id, { content_id })],
  ];
  it.each(ways)(
    'R208: %s counts, for each owner by themselves, and with both any',
    async (_name, give) => {
      // With two seeds, so that no draw is right by chance.
      for (const seed of [0, 1]) {
        await resetDatabase();
        const { kid, other, phone, go } = await pairWith(19);
        phone.app.seed.value = seed;
        await give(kid.id, first);
        for (const species_id of [first, second]) await give(other.id, species_id);
        const old = new Set((await rows('grants')).map(({ id }) => id));

        await dated(await go());

        const drawn = async (memberId: string) =>
          (await friendshipEggsOf(memberId)).find(({ id }) => !old.has(id))?.content_id;
        expect(await drawn(kid.id)).toBe(second);
        expect(await drawn(other.id)).toBe(friendshipSpecies(nextSeed(seed)));
      }
    },
  );

  it('R208: what is delivered, or of somebody else, does not count', async () => {
    const { world, kid, phone, go } = await pairWith(19);
    const seed = [0, 1].find((one) => friendshipSpecies(one) === first) ?? 0;
    phone.app.seed.value = seed;
    await seedBaby(world.tutor.id, { species_id: first });
    await seedPendingEgg(world.otherTutor.id, { content_id: first });
    const { id } = await seedPendingEgg(kid.id, { content_id: first });
    await update('grants', id, { status: 'delivered', delivered_at: TEST_NOW });

    expect((await dated(await go())).granted).toMatchObject([{ speciesId: first }]);
  });
});

describe('races', () => {
  it('R221: both reach it at once, one inside the other, from 19', async () => {
    const { kid, other, phone, go, goBack } = await pairWith(19);
    let inner: Awaited<ReturnType<typeof dated>> | undefined;
    const slow = overtaken(phone, async () => {
      inner = await dated(await goBack());
    });

    const outer = await dated(await go(slow.phone));

    expect(slow.guardedBatches()).toBe(2);
    expect(inner?.granted).toHaveLength(1);
    expect(outer).toMatchObject({ granted: [], friendship: { points: 23, leveledUp: false } });
    expect(await onlyRow('friendships')).toMatchObject({ milestones_granted: 1, version: 3 });
    expect(await eggsOfBoth(kid.id, other.id)).toEqual([1, 1]);
    expect(await eggFacts()).toHaveLength(2);
  });

  it('R221: both truly at the same time', async () => {
    const { kid, other, go, goBack } = await pairWith(19);

    const answers = await Promise.all([go().then(dated), goBack().then(dated)]);

    expect(answers.map(({ granted }) => granted.length).sort()).toEqual([0, 1]);
    expect(await eggsOfBoth(kid.id, other.id)).toEqual([1, 1]);
    expect(await onlyRow('friendships')).toMatchObject({ points: 23, milestones_granted: 1 });
  });

  it('R221: only the version of the pair has moved', async () => {
    const { kid, other, row, phone, go } = await pairWith(19);
    const slow = overtaken(phone, () =>
      update('friendships', row.id, { points: 21, milestones_granted: 1, version: 2 }),
    );

    expect((await dated(await go(slow.phone))).granted).toEqual([]);

    expect(slow.guardedBatches()).toBe(2);
    expect(await eggsOfBoth(kid.id, other.id)).toEqual([0, 0]);
  });

  it('R222: from 18 and both sad, the egg is of the one that starts again', async () => {
    const { kid, other, phone, go, goBack } = await pairWith(18, {}, sad);
    let inner: Awaited<ReturnType<typeof dated>> | undefined;
    const slow = overtaken(phone, async () => {
      inner = await dated(await goBack());
    });

    const outer = await dated(await go(slow.phone));

    expect(inner).toMatchObject({ granted: [], friendship: { points: 19 } });
    expect(outer).toMatchObject({ granted: [{ kind: 'egg' }], friendship: { points: 20 } });
    expect(await eggsOfBoth(kid.id, other.id)).toEqual([1, 1]);
  });

  it('R223: another Member with the same one: two eggs of different Species', async () => {
    const { world, other, visited, phone, phoneOf, go } = await pairWith(19);
    const theirs = await seedBaby(world.tutor.id, fine);
    await seedFriendship(theirs, visited, 19);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => dated(await sendDate(tutor, visited.id, theirs.id)));

    await dated(await go(slow.phone));

    expect(slow.guardedBatches()).toBe(2);
    expect((await speciesOf(other.id)).sort()).toEqual([first, second].sort());
  });

  it('R224: another Member with another one of the same owner: both at once, and may repeat', async () => {
    const { world, other, phone, phoneOf, go } = await pairWith(19);
    const theirs = await seedBaby(world.tutor.id, fine);
    const another = await seedBaby(other.id, fine);
    await seedFriendship(theirs, another, 19);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => dated(await sendDate(tutor, another.id, theirs.id)));

    await dated(await go(slow.phone));

    expect(slow.guardedBatches()).toBe(1);
    expect(new Set(await speciesOf(other.id)).size).toBe(1);
    expect(await eggsOfBoth(other.id)).toEqual([2]);
  });

  it.each([
    ['the actor', 'kid'],
    ['the other owner', 'other'],
  ] as const)('R225: an adoption fills the house of %s meanwhile', async (_name, who) => {
    const { world, phone, phoneOf, go } = await pairWith(19);
    const { id } = world[who];
    for (let home = 2; home < HOME_MAX; home += 1) await seedCarogotchi(id);
    const owner = await phoneOf(who);
    const version = async () => Number((await rowById('members', id))?.version);
    const before = await version();
    const slow = overtaken(phone, async () => expect((await adopt(owner)).status).toBe(201));

    expect((await dated(await go(slow.phone))).granted).toHaveLength(1);

    expect(slow.guardedBatches()).toBe(1);
    // The adoption is what moves it, and the date does not.
    expect(await version()).toBe(before + 1);
    const [egg] = await friendshipEggsOf(id);
    expect(await (await claimEgg(owner, String(egg?.id))).json()).toMatchObject({
      error: { code: 'state_changed', details: { reason: 'home_full' } },
    });
    expect(await friendshipEggsOf(id)).toMatchObject([{ status: 'pending' }]);
  });

  it.each([
    ['the actor', 'kid'],
    ['the other owner', 'other'],
  ] as const)('R226: %s brings home the egg that they had of friendship', async (_name, who) => {
    const { world, phone, phoneOf, go } = await pairWith(19);
    const { id } = world[who];
    // The Species that the seed would give to somebody without any.
    const had = friendshipSpecies(who === 'kid' ? 0 : nextSeed(0));
    const egg = await seedPendingEgg(id, { content_id: had });
    const owner = await phoneOf(who);
    const slow = overtaken(phone, async () =>
      expect((await claimEgg(owner, egg.id)).status).toBe(201),
    );

    await dated(await go(slow.phone));

    expect(slow.guardedBatches()).toBe(1);
    expect(await speciesOf(id)).toEqual([had === first ? second : first]);
  });

  it('R226: the other owner hatches theirs of friendship meanwhile', async () => {
    const { other, theirs, phone, go } = await pairWith(19);
    const had = friendshipSpecies(nextSeed(0));
    const egg = await seedReadyEgg(other.id, { species_id: had });
    const slow = overtaken(phone, async () =>
      expect((await hatch(theirs, egg.id)).status).toBe(200),
    );

    await dated(await go(slow.phone));

    expect(slow.guardedBatches()).toBe(1);
    expect(await speciesOf(other.id)).toEqual([had === first ? second : first]);
  });

  it.each([
    ['other', 'not_found', false],
    ['other', 'not_found', true],
    ['kid', 'unauthenticated', false],
    ['kid', 'unauthenticated', true],
  ] as const)('R227: %s is retired meanwhile: %s (bare: %s)', async (who, code, bare) => {
    const { world, row, phone, go } = await pairWith(19);
    const slow = overtaken(phone, () =>
      bare
        ? update('members', world[who].id, { status: 'retired', pin_hmac: null, pin_salt: null })
        : retiredByAdmin(world, world[who].id),
    );

    expect(await codeOf(await go(slow.phone))).toBe(code);

    expect(await friendships()).toEqual([row]);
    expect(await eggsOfBoth(world.kid.id, world.other.id)).toEqual([0, 0]);
    expect(await eggFacts()).toEqual([]);
  });

  it('the visited one goes to rest meanwhile: no egg for either', async () => {
    const { world, phoneOf, phone } = await pairWith(0);
    const own = await seedBaby(world.kid.id, fine);
    const grown = await seedAdult(world.other.id, fine);
    const row = await seedFriendship(own, grown, 19);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, async () =>
      expect((await sendToRest(owner, grown.id)).status).toBe(200),
    );

    expect(await codeOf(await sendDate(slow.phone, grown.id, own.id))).toBe('not_found');

    expect(await rowById('friendships', row.id)).toEqual(row);
    expect(await eggsOfBoth(world.kid.id, world.other.id)).toEqual([0, 0]);
  });

  it.each(['kid', 'other'] as const)(
    'R228: the key of %s is already there: a conflict after three attempts',
    async (who) => {
      const { world, row, phone, go } = await pairWith(19);
      const { id } = world[who];
      await seedPendingEgg(id, { grant_key: `friendship:${row.id}:1:${id}` });
      const before = await everythingKept();
      const { phone: watched, batches } = recorded(phone);

      expect(await codeOf(await go(watched))).toBe('conflict');

      expect(batches).toHaveLength(3);
      expect(await everythingKept()).toEqual(before);
    },
  );
});

it('R229: each one brings home their own, which adds one to their version, and it hatches', async () => {
  const { kid, other, phone, theirs, go } = await pairWith(19);
  await dated(await go());
  const [mine] = await friendshipEggsOf(kid.id);
  const [ofOther] = await friendshipEggsOf(other.id);
  expect(await (await listMine(theirs)).json()).toMatchObject({
    pendingEggs: [{ grantId: ofOther?.id, speciesId: ofOther?.content_id, reason: 'friendship' }],
  });
  expect(await codeOf(await claimEgg(phone, String(ofOther?.id)))).toBe('not_found');
  const before = Number((await rowById('members', kid.id))?.version);

  const claimed = await claimEgg(phone, String(mine?.id));

  expect(claimed.status).toBe(201);
  expect(Number((await rowById('members', kid.id))?.version)).toBe(before + 1);
  const { carogotchi } = await claimed.json<{ carogotchi: { id: string; speciesId: string } }>();
  expect(carogotchi.speciesId).toBe(mine?.content_id);
  await update('carogotchis', carogotchi.id, { warmth: SPECIES.egg.warmthToHatch });
  expect((await hatch(phone, carogotchi.id)).status).toBe(200);
  expect((await rows('activity')).find(({ type }) => type === 'carogotchi.hatched')).toMatchObject({
    origin: 'friendship',
  });
});

it('the content of today has the figures that these tests write', () => {
  expect(rules).toMatchObject({ firstEggAt: 20, eggEvery: 30, pointsWell: 2, pointsUnwell: 1 });
});
