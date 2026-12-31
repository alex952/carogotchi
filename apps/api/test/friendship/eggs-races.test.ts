/**
 * What happens at once with a date that reaches a milestone (R221 to R228 of CONTRACTS-7.2.md and the
 * races 1 and 13 of the design). As in `date-races.test.ts`, `overtaken` places another command between
 * the read of one and its batch.
 */
import { nextSeed } from '@caromagotchi/rules/pick';
import { beforeEach, describe, expect, it } from 'vitest';
import { eggFacts, HOME_MAX, NOW, overtaken } from '../collection/setup';
import { answerOf } from '../support/admin';
import { adopted, hatched, listed, success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  adopt,
  bringHome,
  claimEgg,
  hatch,
  newCommandId,
  seedAdult,
  seedBaby,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import {
  dated,
  everythingKept,
  friendshipEggs,
  friendshipEggsOf,
  friendshipSpecies,
  friendships,
  levelUpFacts,
  milestoneOf,
  NOT_FOUND,
  neighbours,
  ROOMY,
  seedFriendship,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { update } from '../support/inspect';
import { told } from '../support/social';

beforeEach(resetDatabase);

const byKey = (one: { grant_key?: unknown }, other: { grant_key?: unknown }) =>
  String(one.grant_key).localeCompare(String(other.grant_key));

/** The kid with their neighbour, a date away from their first egg. */
async function atMilestone(points = 19, ...seeds: Parameters<typeof neighbours>) {
  const context = await neighbours(...seeds);
  const { world, mine, pet, phone, phoneOf } = context;
  const row = await seedFriendship(mine, pet, points);
  const own = await phoneOf('other');
  return {
    ...context,
    row,
    /** The phone of the other owner, and their date with the same pair. */
    own,
    fromKid: (from: Browser = phone, command = {}) => sendDate(from, pet.id, mine.id, command),
    fromOther: () => sendDate(own, mine.id, pet.id),
    sides: {
      kid: { member: world.kid, pet: mine },
      other: { member: world.other, pet },
    },
  };
}

describe('both owners at once with the same pair', () => {
  it('E07-REQ-47, E07-REQ-54 (R221): at 19, both `well`: the second one starts again, and there are two rows and not four', async () => {
    const { world, row, phone, fromKid, fromOther, sides } = await atMilestone();
    let first: Awaited<ReturnType<typeof dated>> | undefined;
    const slow = overtaken(phone, async () => {
      first = await dated(await fromOther());
    });

    const second = await dated(await fromKid(slow.phone));

    expect(slow.guardedBatches()).toBe(2);
    expect(first?.friendship).toMatchObject({ points: 21, leveledUp: true });
    const [theirs] = await friendshipEggsOf(world.other.id);
    expect(first?.granted).toMatchObject([{ grantId: theirs?.id }]);
    expect(second.friendship).toMatchObject({ points: 23, level: 5, leveledUp: false });
    expect(second.granted).toEqual([]);
    const milestone = milestoneOf({
      friendshipId: row.id,
      number: 1,
      actor: sides.other,
      other: sides.kid,
    });
    expect((await friendshipEggs()).sort(byKey)).toEqual(milestone.grants.sort(byKey));
    expect(await eggFacts()).toStrictEqual(milestone.facts);
    expect(await friendships()).toMatchObject([{ points: 23, milestones_granted: 1, version: 3 }]);
    expect(await levelUpFacts()).toHaveLength(1);
  });

  it('E07-REQ-47, E07-REQ-54 (R221): at the same instant: one of the two answers has the egg, and each has theirs', async () => {
    const { world, fromKid, fromOther } = await atMilestone();

    const answers = await Promise.all([fromKid(), fromOther()]);

    const found = [];
    for (const response of answers) found.push(await dated(response));
    expect(found.map(({ friendship }) => friendship.points).sort()).toEqual([21, 23]);
    for (const { friendship, granted } of found) {
      expect(granted).toHaveLength(friendship.points === 21 ? 1 : 0);
    }
    for (const { id } of [world.kid, world.other]) {
      expect(await friendshipEggsOf(id)).toHaveLength(1);
    }
    expect(await eggFacts()).toHaveLength(2);
    expect(await friendships()).toMatchObject([{ points: 23, milestones_granted: 1 }]);
  });

  it('E07-REQ-47, E07-REQ-54 (R222): at 18, both `sad` because of their food: the egg is in the answer of the second', async () => {
    const hungry = { food: 100, wellbeing: 'sad', sad_since: NOW } as const;
    const { row, phone, fromKid, fromOther, sides } = await atMilestone(18, hungry, hungry);
    let first: Awaited<ReturnType<typeof dated>> | undefined;
    const slow = overtaken(phone, async () => {
      first = await dated(await fromOther());
      expect(await friendshipEggs()).toEqual([]);
    });

    const second = await dated(await fromKid(slow.phone));

    expect(first?.friendship).toMatchObject({ points: 19, level: 4 });
    expect(first?.granted).toEqual([]);
    expect(second.friendship).toMatchObject({ points: 20, level: 5, leveledUp: true });
    expect(second.granted).toHaveLength(1);
    const milestone = milestoneOf({
      friendshipId: row.id,
      number: 1,
      actor: sides.kid,
      other: sides.other,
    });
    expect((await friendshipEggs()).sort(byKey)).toEqual(milestone.grants.sort(byKey));
    expect(await friendships()).toMatchObject([{ points: 20, milestones_granted: 1 }]);
  });

  it('E07-REQ-47 (R213, R221): the row of the pair alone changes meanwhile: its `version` starts it again', async () => {
    const { row, phone, fromKid } = await atMilestone();
    // No command does this: neither Carogotchi changes, so that only the pair is in the way.
    const slow = overtaken(phone, () =>
      update('friendships', row.id, { points: 21, level: 5, milestones_granted: 1, version: 2 }),
    );

    const { friendship, granted } = await dated(await fromKid(slow.phone));

    expect(slow.guardedBatches()).toBe(2);
    expect(friendship.points).toBe(23);
    expect(granted).toEqual([]);
    expect(await friendshipEggs()).toEqual([]);
    expect(await friendships()).toMatchObject([{ milestones_granted: 1, version: 3 }]);
  });
});

describe('another Member, with one of the same owner', () => {
  it('E07-REQ-39, E07-REQ-47 (R223): the same one: it starts again and sees the egg that waits', async () => {
    const { world, pet, phone, phoneOf, fromKid } = await atMilestone();
    const cousin = await seedBaby(world.tutor.id, ROOMY);
    await seedFriendship(cousin, pet, 19);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => {
      expect((await dated(await sendDate(tutor, pet.id, cousin.id))).granted).toHaveLength(1);
    });

    expect((await dated(await fromKid(slow.phone))).granted).toHaveLength(1);

    expect(slow.guardedBatches()).toBe(2);
    const theirs = (await friendshipEggsOf(world.other.id)).map((egg) => egg.content_id);
    const first = friendshipSpecies(nextSeed(0));
    expect(theirs.sort()).toEqual([first, friendshipSpecies(nextSeed(0), [first])].sort());
    expect(new Set(theirs).size, 'two different ones').toBe(2);
    for (const { id } of [world.kid, world.tutor]) {
      expect(await friendshipEggsOf(id)).toMatchObject([{ content_id: friendshipSpecies(0) }]);
    }
  });

  it('E07-REQ-39, E07-REQ-47 (R224): another one: both are saved at the first attempt, and the Species may be the same', async () => {
    const { world, phone, phoneOf, fromKid } = await atMilestone();
    const [cousin, second] = [
      await seedBaby(world.tutor.id, ROOMY),
      await seedBaby(world.other.id, ROOMY),
    ];
    await seedFriendship(cousin, second, 19);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => dated(await sendDate(tutor, second.id, cousin.id)));

    expect((await dated(await fromKid(slow.phone))).granted).toHaveLength(1);

    expect(slow.guardedBatches()).toBe(1);
    const same = friendshipSpecies(nextSeed(0));
    expect(await friendshipEggsOf(world.other.id)).toMatchObject([
      { content_id: same },
      { content_id: same },
    ]);
    expect(await friendshipEggs()).toHaveLength(4);
  });
});

describe('either owner meanwhile', () => {
  const OWNERS = ['kid', 'other'] as const;

  it.each(
    OWNERS.flatMap((who) =>
      (['adopts', 'brings an egg home', 'brings one that rests home'] as const).map(
        (how) => [who, how] as const,
      ),
    ),
  )(
    'E07-REQ-41 (R225): the %s %s and fills their house: 200 at once, and both eggs wait',
    async (who, how) => {
      const { world, phone, phoneOf, fromKid } = await atMilestone();
      const { id } = world[who];
      for (let at = 2; at < HOME_MAX; at += 1) await seedAdult(id);
      const waits = await seedPendingEgg(id);
      const rests = await seedResting(id);
      const theirs = await phoneOf(who);
      const slow = overtaken(phone, async () => {
        if (how === 'adopts') await adopted(await adopt(theirs));
        if (how === 'brings an egg home') await success(await claimEgg(theirs, waits.id), 201);
        if (how === 'brings one that rests home') await success(await bringHome(theirs, rests.id));
      });

      expect((await dated(await fromKid(slow.phone))).granted).toHaveLength(1);

      expect(slow.guardedBatches()).toBe(1);
      for (const owner of OWNERS) {
        expect(await friendshipEggsOf(world[owner].id)).toMatchObject([{ status: 'pending' }]);
      }
      const [egg] = await friendshipEggsOf(id);
      expect(await told(await claimEgg(theirs, String(egg?.id)))).toEqual(
        stateChanged('home_full'),
      );
      expect((await listed(theirs)).pendingEggs.map(({ grantId }) => grantId)).toContain(egg?.id);
    },
  );

  it.each(
    OWNERS.flatMap((who) =>
      (['brings home', 'hatches'] as const).map((how) => [who, how] as const),
    ),
  )(
    'E07-REQ-39, E07-REQ-41 (R226): the %s %s one of friendship that they had: 200 at once, and it still counts',
    async (who, how) => {
      const { world, phone, phoneOf, fromKid } = await atMilestone();
      const { id } = world[who];
      const seed = who === 'kid' ? 0 : nextSeed(0);
      const has = friendshipSpecies(seed);
      const theirs = await phoneOf(who);
      const egg =
        how === 'hatches'
          ? await seedReadyEgg(id, { species_id: has })
          : await seedPendingEgg(id, { content_id: has, reason: 'friendship' });
      const slow = overtaken(phone, async () => {
        if (how === 'hatches') await hatched(await hatch(theirs, egg.id));
        else await success(await claimEgg(theirs, egg.id), 201);
      });

      await dated(await fromKid(slow.phone));

      expect(slow.guardedBatches()).toBe(1);
      expect(await friendshipEggsOf(id)).toMatchObject([
        { content_id: friendshipSpecies(seed, [has]) },
      ]);
    },
  );

  it.each([
    ['the other owner', 'other', '404 not_found'],
    ['the actor', 'kid', '401 unauthenticated'],
  ] as const)(
    'E07-REQ-47 (R227): %s is retired: no egg for either, and the pair as it was',
    async (_, who, refusal) => {
      const { world, row, phone, retire, fromKid } = await atMilestone();
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await retire(world[who].id);
        before = await everythingKept();
      });

      expect(await answerOf(await fromKid(slow.phone))).toBe(refusal);

      expect(before).toBeDefined();
      expect(await everythingKept()).toEqual(before);
      expect(await friendshipEggs()).toEqual([]);
      expect(await friendships()).toEqual([row]);
    },
  );

  it('E07-REQ-47 (R227): the other owner was retired before: not_found, and no egg', async () => {
    const { world, row, retire, fromKid } = await atMilestone();
    await retire(world.other.id);
    expect(await told(await fromKid())).toEqual(NOT_FOUND);
    expect(await friendshipEggs()).toEqual([]);
    expect(await friendships()).toEqual([row]);
  });
});

describe('the unique key, the last defence', () => {
  it.each(['kid', 'other'] as const)(
    'E07-REQ-47 (R228): that of the %s is there already: `conflict` after three attempts, and nothing saved',
    async (who) => {
      const { world, row, phone, fromKid } = await atMilestone();
      // Only a fault could leave it so: the egg is there and `milestones_granted` is behind.
      await seedPendingEgg(world[who].id, {
        grant_key: `friendship:${row.id}:1:${world[who].id}`,
        reason: 'friendship',
      });
      const before = await everythingKept();
      const slow = overtaken(phone, async () => undefined);
      const command = { commandId: newCommandId() };

      expect(await answerOf(await fromKid(slow.phone, command))).toBe('409 conflict');

      expect(slow.guardedBatches()).toBe(3);
      expect(await everythingKept()).toEqual(before);
    },
  );

  it('E07-REQ-47 (R163, R228): the pair never stops changing: `conflict`, and no egg', async () => {
    const { row, phone, fromKid } = await atMilestone();
    let version = 1;
    const slow = overtaken(
      phone,
      async () => {
        version += 1;
        await update('friendships', row.id, { version });
      },
      false,
    );
    const command = { commandId: newCommandId() };

    expect(await answerOf(await fromKid(slow.phone, command))).toBe('409 conflict');

    expect(slow.guardedBatches()).toBe(3);
    expect(await friendshipEggs()).toEqual([]);
    expect(await friendships()).toEqual([{ ...row, version: 4 }]);
    // The same command, once it is left alone.
    expect((await dated(await fromKid(phone, command))).granted).toHaveLength(1);
    expect(await friendshipEggs()).toHaveLength(2);
  });
});
