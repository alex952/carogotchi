import { env } from 'cloudflare:workers';
import { limits } from '@caromagotchi/content/data';
import { dateResponseSchema } from '@caromagotchi/contracts/interactions';
import { transitionId } from '@caromagotchi/rules/care';
import { beforeEach, describe, expect, it } from 'vitest';
import { overtaken, setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { type Browser, newBrowser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  EMPTY,
  facts,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import {
  dateFacts,
  friendships,
  levelUpFacts,
  pairOf,
  seedFriendship,
} from '../../../test/support/friendship';
import {
  onlyRow,
  rowById,
  rows,
  snapshotExceptRenewal,
  update,
} from '../../../test/support/inspect';
import { seedStack } from '../../../test/support/items';
import { retiredByAdmin } from '../../../test/support/retirement';
import { sendGift, sendHelp } from '../../../test/support/social';
import { AN_UNKNOWN_ID } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What a date saves, what it refuses and its races. The acceptance tests are in `test/friendship`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const TODAY = '2026-01-15';
const sick = { ...EMPTY, wellbeing: 'sick' } as const;
/** Awake and well, with room for the happiness of two dates. */
const fine = { food: 3000, hygiene: 3000, happiness: 2000, energy: 5000 } as const;

const dateAs = (
  memberId: string,
  phone: Browser,
  id: string,
  withCarogotchiId: string,
  sent: Readonly<Record<string, unknown>> = {},
) =>
  phone.post(`/api/carogotchis/${id}/date`, {
    commandId: newCommandId(),
    memberId,
    withCarogotchiId,
    ...sent,
  });

/** `ok`, or the code of the refusal with its reason or fields. */
async function outcome(response: Response): Promise<string> {
  if (response.status === 200) return 'ok';
  const { error } = await response.clone().json<{
    error: { code: string; details?: { reason?: string; fields?: string[] } };
  }>();
  const { code, details } = error;
  return [code, details?.reason ?? details?.fields?.join()].filter(Boolean).join(' ');
}

/** The answer as it was sent, which must also be that of the contract. */
async function accepted(response: Response) {
  const text = await response.text();
  expect(response.status, text).toBe(200);
  const body = JSON.parse(text);
  expect(dateResponseSchema.parse(body), 'no key is left over').toStrictEqual(body);
  return body as ReturnType<typeof dateResponseSchema.parse>;
}

const datesOf = async (memberId: string) =>
  (await rows('daily_usage')).find((row) => row.member_id === memberId && row.usage_type === 'date')
    ?.count;

/** The kid with one of theirs, and somebody of another Family with another. */
async function pair() {
  const setup = await setUp();
  const { kid, other } = setup.world;
  const phone = await setup.phoneOf('kid');
  const own = await seedBaby(kid.id, fine);
  const visited = await seedAdult(other.id, fine);
  const go = (sent?: Readonly<Record<string, unknown>>, from = phone) =>
    dateAs(kid.id, from, visited.id, own.id, sent);
  return { ...setup, kid, other, phone, own, visited, go };
}

describe('a date', () => {
  it('R142, R143, R156 to R159: saves one batch in its order, with what time had left of both', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, familyA, familyB } = world;
    // Own has just become sad and the other has fallen sick, and nobody has saved it.
    const ownSaved = TEST_NOW - 1920 * MINUTE;
    const theirSaved = TEST_NOW - 3360 * MINUTE;
    const own = await seedBaby(kid.id, { last_updated_at: ownSaved, version: 3 });
    const visited = await seedBaby(other.id, { last_updated_at: theirSaved, version: 7 });
    const row = await seedFriendship(own, visited, 3, {
      version: 5,
      created_at: 1,
      last_date_at: 2,
    });
    const batches: Batch[] = [];
    const real = createD1Store(env.DB);
    const store: Store = {
      ...real,
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };
    const phone = sameBrowser(await phoneOf('kid'), { store });

    const body = await accepted(await dateAs(kid.id, phone, visited.id, own.id));

    expect(body).toMatchObject({
      serverNow: TEST_NOW,
      carogotchi: { id: visited.id, version: 8, wellbeing: 'sick', stats: { happiness: 1440 } },
      own: { id: own.id, version: 4, wellbeing: 'sad', stats: { food: 1440, happiness: 2880 } },
      friendship: { level: 1, points: 4, crossFamily: true, nextEggAt: 20, leveledUp: true },
      granted: [],
      interactions: { date: { used: 1, max: limits.date } },
    });
    expect(body.carogotchi).not.toHaveProperty('actions');
    expect(Object.keys(body.own.actions)).toHaveLength(7);
    expect(body).not.toHaveProperty('transitions');

    expect(batches).toHaveLength(1);
    expect(batches[0]?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'memberActive', memberId: other.id },
      { name: 'versionIs', table: 'carogotchis', id: own.id, version: 3 },
      { name: 'versionIs', table: 'carogotchis', id: visited.id, version: 7 },
      { name: 'versionIs', table: 'friendships', id: row.id, version: 5 },
      { name: 'usageBelow', memberId: kid.id, usageType: 'date', clanDay: TODAY, max: 1 },
    ]);
    const saved = batches[0]?.statements ?? [];
    expect(saved.map(({ sql }) => /^\s*(?:UPDATE|INSERT INTO) (\w+)/.exec(sql)?.[1])).toEqual([
      'carogotchis',
      'carogotchis',
      'friendships',
      'daily_usage',
      'command_receipts',
    ]);
    expect([saved[0]?.params.at(-1), saved[1]?.params.at(-1)]).toEqual([own.id, visited.id]);
    expect(await friendships()).toEqual([
      { ...row, points: 4, level: 1, last_date_at: TEST_NOW, version: 6 },
    ]);

    const nobody = { actor_member_id: null, actor_family_id: null, other_carogotchi_id: null };
    const ofKid = { ...nobody, owner_member_id: kid.id, owner_family_id: familyA.id };
    const ofOther = { ...nobody, owner_member_id: other.id, owner_family_id: familyB.id };
    const sadAt = theirSaved + 1920 * MINUTE;
    const byKid = {
      ...ofOther,
      actor_member_id: kid.id,
      actor_family_id: familyA.id,
      carogotchi_id: visited.id,
      other_carogotchi_id: own.id,
      origin: null,
      occurred_at: TEST_NOW,
      recorded_at: TEST_NOW,
    };
    expect(await facts()).toMatchObject([
      {
        ...ofKid,
        id: transitionId(own.id, {
          type: 'carogotchi.became_sad',
          occurredAt: TEST_NOW,
          stats: [],
        }),
        carogotchi_id: own.id,
        occurred_at: TEST_NOW,
      },
      { ...ofOther, type: 'carogotchi.became_sad', carogotchi_id: visited.id, occurred_at: sadAt },
      { ...ofOther, type: 'carogotchi.became_sick', carogotchi_id: visited.id },
      { ...byKid, type: 'interaction.date', payload: { points: 4, level: 1 } },
      { ...byKid, type: 'friendship.level_up', payload: { level: 1 } },
    ]);
  });

  it('R156, R160: the first one makes the row, and nothing that is not of a date', async () => {
    const { kid, other, own, visited, go } = await pair();
    await seedUsage(kid.id, DAILY_MAX);
    for (const type of ['help', 'gift', 'emote', 'visit'] as const) {
      await seedUsage(kid.id, limits[type], TEST_NOW, type);
    }
    const before = await snapshotExceptRenewal();

    const { friendship } = await accepted(await go());

    expect(friendship).toEqual({
      level: 0,
      points: 2,
      crossFamily: true,
      nextEggAt: 20,
      leveledUp: false,
    });
    expect(await onlyRow('friendships')).toEqual({
      id: expect.any(String),
      ...pairOf(own, visited),
      cross_family: 1,
      points: 2,
      level: 0,
      milestones_granted: 0,
      created_at: TEST_NOW,
      last_date_at: TEST_NOW,
      version: 1,
    });
    const after = await snapshotExceptRenewal();
    const changed = Object.keys(after).filter(
      (table) => JSON.stringify(after[table]) !== JSON.stringify(before[table]),
    );
    expect(changed.sort()).toEqual([
      'activity',
      'carogotchis',
      'command_receipts',
      'daily_usage',
      'friendships',
    ]);
    expect((await rows('activity')).map(({ type }) => type)).toEqual(['interaction.date']);
    expect(await rowById('carogotchis', visited.id)).toEqual({
      ...visited,
      happiness: 3440,
      version: 2,
    });
    expect([await datesOf(kid.id), await datesOf(other.id)]).toEqual([1, undefined]);
  });

  it('R142: two of one Family have no next egg, and 20 points give the first one', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, other } = world;
    const own = await seedBaby(kid.id, fine);
    const sibling = await seedBaby(tutor.id, fine);
    const stranger = await seedBaby(other.id, fine);
    await seedFriendship(own, stranger, 19);
    const phone = await phoneOf('kid');

    const near = await accepted(await dateAs(kid.id, phone, sibling.id, own.id));
    expect(near.friendship).toMatchObject({ crossFamily: false, nextEggAt: null });
    expect(await onlyPairOf(own, sibling)).toMatchObject({ cross_family: 0 });

    // By then the one that is visited is sad, so it is worth 1.
    const clock = new TestClock();
    clock.advance(DAY / 2);
    const far = await accepted(
      await dateAs(kid.id, sameBrowser(phone, { clock }), stranger.id, own.id),
    );
    expect(far).toMatchObject({
      friendship: { level: 5, points: 20, nextEggAt: 50, leveledUp: true },
      granted: [{ kind: 'egg', reason: 'friendship' }],
    });
    expect(await onlyPairOf(own, stranger)).toMatchObject({ milestones_granted: 1 });
    expect((await rows('activity')).filter(({ type }) => type === 'egg.granted')).toHaveLength(2);
  });

  it('R159: no fact is dated before what either has lived', async () => {
    const { own, visited, go } = await pair();
    await update('carogotchis', own.id, { last_updated_at: TEST_NOW + 9 });
    await update('carogotchis', visited.id, { last_updated_at: TEST_NOW + 5 });
    await seedFriendship(own, visited, 3);

    await accepted(await go());

    expect([...(await dateFacts()), ...(await levelUpFacts())]).toMatchObject([
      { occurred_at: TEST_NOW + 9, recorded_at: TEST_NOW },
      { occurred_at: TEST_NOW + 9, recorded_at: TEST_NOW },
    ]);
  });
});

const onlyPairOf = async (one: { id: string }, other: { id: string }) => {
  const { carogotchi_a_id: a, carogotchi_b_id: b } = pairOf(one, other);
  return (await friendships()).find(
    (row) => row.carogotchi_a_id === a && row.carogotchi_b_id === b,
  );
};

describe('what is refused', () => {
  it('R145: any other can be visited, whatever the role, while there is such a one', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id, fine);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id);

    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      const own = await seedBaby(world[who].id, fine);
      const to = async (id: string) => outcome(await dateAs(world[who].id, phone, id, own.id));
      expect(
        [
          await to(home.id),
          await to(resting.id),
          await to(gone.id),
          await to(AN_UNKNOWN_ID),
          await to('no-uuid'),
        ],
        who,
      ).toEqual([
        who === 'kid' ? 'forbidden' : 'ok',
        who === 'kid' ? 'forbidden' : 'not_found',
        ...Array(3).fill('not_found'),
      ]);
    }
  });

  it('R146, R147, R149 to R152: each reason in its order, and nothing is saved', async () => {
    const { world, kid, other, phone, phoneOf, visited } = await pair();
    await seedUsage(kid.id, limits.date, TEST_NOW, 'date');
    const egg = await seedCarogotchi(other.id);
    const asleep = await seedBaby(other.id, { ...sick, asleep: 1 });
    const well = await seedBaby(kid.id, fine);
    // Well as it was saved, and sick by now.
    const ill = await seedBaby(kid.id, { last_updated_at: TEST_NOW - 4000 * MINUTE });
    const sleeper = await seedBaby(kid.id, { ...fine, asleep: 1 });
    const unborn = await seedCarogotchi(kid.id);
    const resting = await seedResting(kid.id);
    const sibling = await seedBaby(world.tutor.id, fine);
    const hidden = await seedResting(world.tutor.id);
    const gone = await seedAdult(world.retired.id);
    const strange = await seedBaby(other.id, { species_id: 'desconocida' });
    const admin = await phoneOf('admin');
    const before = await snapshotExceptRenewal();
    const to = async (id: string, withId: unknown, memberId = kid.id, from = phone) =>
      outcome(
        await from.post(`/api/carogotchis/${id}/date`, {
          commandId: newCommandId(),
          memberId,
          withCarogotchiId: withId,
        }),
      );

    // `memberId` goes before own.
    expect(await to(egg.id, AN_UNKNOWN_ID, other.id)).toBe('forbidden');
    for (const id of [sibling.id, visited.id, egg.id])
      expect(await to(egg.id, id)).toBe('forbidden');
    for (const id of [hidden.id, gone.id, strange.id, AN_UNKNOWN_ID, 'no-uuid', undefined]) {
      expect(await to(egg.id, id)).toBe('validation_failed withCarogotchiId');
    }
    // An administrator is not told more.
    expect(await to(visited.id, hidden.id, world.admin.id, admin)).toBe(
      'validation_failed withCarogotchiId',
    );
    for (const { id } of [ill, sleeper, unborn, resting]) {
      expect(await to(egg.id, id)).toBe('state_changed own_unavailable');
    }
    expect(await to(egg.id, well.id)).toBe('state_changed egg');
    expect(await to(asleep.id, well.id)).toBe('state_changed asleep');
    expect(await to(visited.id, well.id)).toBe('daily_limit_reached');
    expect(await to(visited.id, 'no-uuid', kid.id, newBrowser())).toBe(
      'validation_failed withCarogotchiId',
    );
    expect(await to(visited.id, well.id, kid.id, newBrowser())).toBe('unauthenticated');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('R153: the date of the day comes back at midnight in Madrid', async () => {
    const { phone, go } = await pair();
    const at = async (instant: number) => {
      const clock = new TestClock();
      clock.advance(instant - TEST_NOW);
      return outcome(await go({}, sameBrowser(phone, { clock })));
    };
    const midnight = Date.UTC(2026, 0, 15, 23);

    expect(await at(TEST_NOW)).toBe('ok');
    expect(await at(midnight - 1)).toBe('daily_limit_reached');
    expect(await at(midnight)).toBe('ok');
    expect(await onlyRow('friendships')).toMatchObject({ points: 4, level: 1, version: 2 });
  });
});

describe('twice, and at once', () => {
  it('R162: the same command gives the same answer on another day, and another body is refused', async () => {
    const { world, kid, other, phone, own, visited, go } = await pair();
    const commandId = newCommandId();
    const first = await (await go({ commandId })).text();
    await update('carogotchis', own.id, { asleep: 1 });
    const another = await seedBaby(other.id, fine);
    const before = await snapshotExceptRenewal();
    const clock = new TestClock();
    clock.advance(DAY);

    expect(await (await go({ commandId }, sameBrowser(phone, { clock }))).text()).toBe(first);
    const reused = [
      await go({ commandId, withCarogotchiId: another.id }),
      await go({ commandId, memberId: world.tutor.id }),
      await dateAs(kid.id, phone, another.id, own.id, { commandId }),
    ];
    for (const response of reused) {
      expect(await outcome(response)).toBe('validation_failed commandId');
    }
    expect(await snapshotExceptRenewal()).toEqual(before);

    await update('carogotchis', visited.id, { resting: 1, rested_at: TEST_NOW });
    expect(await outcome(await go({ commandId }))).toBe('not_found');
  });

  it('R164: the first date of a pair from both sides, one inside the other', async () => {
    const { other, phone, phoneOf, own, visited, go } = await pair();
    const theirs = await phoneOf('other');
    const slow = overtaken(phone, async () =>
      accepted(await dateAs(other.id, theirs, own.id, visited.id)),
    );

    const { friendship } = await accepted(await go({}, slow.phone));

    expect(slow.guardedBatches()).toBe(2);
    expect(friendship).toMatchObject({ points: 4, level: 1, leveledUp: true });
    expect(await onlyRow('friendships')).toMatchObject({ points: 4, level: 1, version: 2 });
    for (const { id } of [own, visited]) {
      expect(await rowById('carogotchis', id)).toMatchObject({ happiness: 4880, version: 3 });
    }
    expect([(await dateFacts()).length, (await levelUpFacts()).length]).toEqual([2, 1]);
  });

  it('R164: the unique key alone stops a second row, and `versionIs` a lost date', async () => {
    const { phone, own, visited, go } = await pair();
    // Only the row of the pair changes: neither Carogotchi tells.
    const created = overtaken(phone, () => seedFriendship(own, visited, 2));
    expect((await accepted(await go({}, created.phone))).friendship.points).toBe(4);
    const row = await onlyRow('friendships');

    const clock = new TestClock();
    clock.advance(DAY / 2);
    const later = sameBrowser(phone, { clock });
    const moved = overtaken(later, () =>
      update('friendships', String(row.id), { points: 10, level: 2, version: 9 }),
    );
    expect((await accepted(await go({}, moved.phone))).friendship.points).toBe(12);

    expect(await onlyRow('friendships')).toMatchObject({ points: 12, version: 10 });
    expect([created.guardedBatches(), moved.guardedBatches()]).toEqual([2, 2]);
  });

  it('R164: from both sides, truly at the same time', async () => {
    const { other, phoneOf, own, visited, go } = await pair();
    const theirs = await phoneOf('other');

    const outcomes = await Promise.all([
      go().then(outcome),
      dateAs(other.id, theirs, own.id, visited.id).then(outcome),
    ]);

    expect(outcomes).toEqual(['ok', 'ok']);
    expect(await onlyRow('friendships')).toMatchObject({ points: 4, level: 1, version: 2 });
    for (const { id } of [own, visited]) {
      expect(await rowById('carogotchis', id)).toMatchObject({ version: 3 });
    }
    expect(await levelUpFacts()).toHaveLength(1);
  });

  it('R165: two Members with the same one are two pairs', async () => {
    const { world, phone, phoneOf, visited, go } = await pair();
    const { tutor } = world;
    const theirs = await seedBaby(tutor.id, fine);
    const tutorPhone = await phoneOf('tutor');
    const slow = overtaken(phone, async () =>
      accepted(await dateAs(tutor.id, tutorPhone, visited.id, theirs.id)),
    );

    await accepted(await go({}, slow.phone));

    expect((await friendships()).map(({ points }) => points)).toEqual([2, 2]);
    expect(await rowById('carogotchis', visited.id)).toMatchObject({ happiness: 4880, version: 3 });
  });

  it.each(['help', 'gift'] as const)(
    'R166: a %s to either meanwhile, and neither effect is lost',
    async (what) => {
      const { world, phone, phoneOf, own, visited, go } = await pair();
      const { admin } = world;
      const helper = await phoneOf('admin');
      await seedStack(admin.id, 'baya', 2);
      const target = what === 'help' ? own : visited;
      const slow = overtaken(phone, async () => {
        const sent =
          what === 'help'
            ? await sendHelp(helper, target.id, 'clean')
            : await sendGift(helper, target.id, 'baya');
        expect(sent.status, await sent.clone().text()).toBe(200);
      });

      await accepted(await go({}, slow.phone));

      const stat = what === 'help' ? 'hygiene' : 'food';
      const after = await rowById('carogotchis', target.id);
      expect(slow.guardedBatches()).toBe(2);
      expect(after).toMatchObject({ happiness: expect.any(Number), version: 3 });
      expect(Number(after?.[stat])).toBeGreaterThan(fine[stat]);
      expect(Number(after?.happiness)).toBeGreaterThanOrEqual(fine.happiness + 1440);
    },
  );

  it.each([
    ['R167: own falls asleep', 'own', 'sleep', 'state_changed own_unavailable'],
    ['R168: the other falls asleep', 'visited', 'sleep', 'state_changed asleep'],
    ['R168: the other goes to rest', 'visited', 'rest', 'not_found'],
  ] as const)('%s before the batch', async (_name, which, what, expected) => {
    const { kid, other, phone, phoneOf, own, visited, go } = await pair();
    await seedBaby(other.id);
    const target = which === 'own' ? own : visited;
    const owner = await phoneOf(which === 'own' ? 'kid' : 'other');
    const slow = overtaken(phone, async () => {
      const done =
        what === 'rest'
          ? await sendToRest(owner, target.id)
          : await takeCare(owner, target.id, what);
      expect(done.status, await done.clone().text()).toBe(200);
    });

    expect(await outcome(await go({}, slow.phone))).toBe(expected);

    expect(await friendships()).toEqual([]);
    expect(await datesOf(kid.id)).toBeUndefined();
    expect(await dateFacts()).toEqual([]);
  });

  it.each([
    ['its owner', 'other', 'not_found', false],
    ['its owner, without a trace in the Carogotchi', 'other', 'not_found', true],
    ['who asks', 'kid', 'unauthenticated', false],
    ['who asks, without a trace in the Carogotchi', 'kid', 'unauthenticated', true],
  ] as const)('R168: %s is retired before the batch', async (_name, who, expected, bare) => {
    const { world, phone, own, visited, go } = await pair();
    const slow = overtaken(phone, () =>
      bare
        ? // As the last attempt of a retirement leaves it (D-E02-27).
          update('members', world[who].id, { status: 'retired', pin_hmac: null, pin_salt: null })
        : retiredByAdmin(world, world[who].id),
    );

    expect(await outcome(await go({}, slow.phone))).toBe(expected);

    expect(await friendships()).toEqual([]);
    expect(await dateFacts()).toEqual([]);
    for (const { id, happiness } of [own, visited]) {
      expect(await rowById('carogotchis', id)).toMatchObject({ happiness });
    }
  });

  it('R169: ten dates at once, each with another one, are one', async () => {
    const { kid, other, phone, own } = await pair();
    const others = [];
    for (let count = 0; count < 10; count += 1) others.push(await seedBaby(other.id, fine));

    const outcomes = await Promise.all(
      others.map(async ({ id }) => outcome(await dateAs(kid.id, phone, id, own.id))),
    );

    expect(outcomes.filter((one) => one === 'ok')).toHaveLength(1);
    expect(
      outcomes.filter((one) => !['ok', 'daily_limit_reached', 'conflict'].includes(one)),
    ).toEqual([]);
    expect(await datesOf(kid.id)).toBe(1);
    expect(await friendships()).toHaveLength(1);
    expect(await dateFacts()).toHaveLength(1);
    expect(await rowById('carogotchis', own.id)).toMatchObject({ version: 2 });
  });

  it('R155, R169: the date of the day is spent meanwhile, and only its guard can tell', async () => {
    const { kid, phone, go } = await pair();
    const slow = overtaken(phone, () => seedUsage(kid.id, limits.date, TEST_NOW, 'date'));

    expect(await outcome(await go({}, slow.phone))).toBe('daily_limit_reached');

    expect(await datesOf(kid.id)).toBe(1);
    expect(await friendships()).toEqual([]);
  });

  it('R169: the same command ten times at once is done once', async () => {
    const { kid, own, visited, go } = await pair();
    const commandId = newCommandId();

    const answers = await Promise.all(
      Array.from({ length: 10 }, async () => (await go({ commandId })).text()),
    );

    expect(new Set(answers).size).toBe(1);
    expect(JSON.parse(String(answers[0]))).toHaveProperty('friendship');
    expect(await datesOf(kid.id)).toBe(1);
    expect(await onlyRow('friendships')).toMatchObject({ points: 2, version: 1 });
    expect(await dateFacts()).toHaveLength(1);
    for (const { id } of [own, visited]) {
      expect(await rowById('carogotchis', id)).toMatchObject({ version: 2 });
    }
  });

  it.each(['own', 'visited'] as const)(
    'R163: after three attempts it is a conflict because of %s, and can be sent again',
    async (which) => {
      const { kid, phone, own, visited, go } = await pair();
      const { id } = which === 'own' ? own : visited;
      let version = 1;
      const slow = overtaken(
        phone,
        () => {
          version += 1;
          return update('carogotchis', id, { version });
        },
        false,
      );
      const commandId = newCommandId();

      expect(await outcome(await go({ commandId }, slow.phone))).toBe('conflict');
      expect(slow.guardedBatches()).toBe(3);
      expect(await datesOf(kid.id)).toBeUndefined();
      expect(await friendships()).toEqual([]);

      expect(await outcome(await go({ commandId }))).toBe('ok');
    },
  );
});
