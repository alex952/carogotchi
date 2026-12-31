/**
 * The eggs of a friendship between two Families: when one is due, to whom, and what it saves and answers
 * (R203 to R207 and R211 to R220 of CONTRACTS-7.2.md). Which Species, in `eggs-species.test.ts`.
 */
import { nextSeed } from '@caromagotchi/rules/pick';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clockOf,
  DAY,
  eggFacts,
  HOME_MAX,
  MINUTE,
  NOW,
  recorded,
  seedDaysInARow,
  tableOf,
} from '../collection/setup';
import { refusing } from '../items/setup';
import { listed, stored, success } from '../support/adoption';
import {
  claimEgg,
  DAILY_MAX,
  FULL,
  facts,
  forgetStreak,
  hatch,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedUsage,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import {
  dated,
  dateFacts,
  everythingKept,
  expectRefusedAs,
  friendshipEggs,
  friendshipEggsOf,
  friendshipSpecies,
  friendships,
  type MilestoneOf,
  milestoneOf,
  neighbours,
  ROOMY,
  SPENT,
  seedFriendship,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rowById, rows, update } from '../support/inspect';
import { clanDay, guards, LOG_KEYS, newFact } from '../support/seams';
import { LIMITS, pageOf, pagePath, seedSick, told } from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

type Neighbours = Awaited<ReturnType<typeof neighbours>>;

/** What a milestone of the kid with their neighbour leaves, or of the neighbour with the kid. */
function milestoneBetween(
  { world, mine, pet }: Neighbours,
  row: { id: unknown },
  changes: Partial<MilestoneOf> = {},
) {
  const kid = { member: world.kid, pet: mine };
  const other = { member: world.other, pet };
  return milestoneOf({ friendshipId: row.id, number: 1, actor: kid, other, ...changes });
}

const typesOf = (all: readonly object[]) => all.map((one) => (one as { type?: unknown }).type);

/** The same rows, in any order. */
const sameRows = (found: readonly unknown[], wanted: readonly unknown[]) => {
  expect(found).toHaveLength(wanted.length);
  expect(found).toEqual(expect.arrayContaining([...wanted]));
};

describe('the first milestone of a pair, column by column', () => {
  it('E07-REQ-35, E07-REQ-36, E07-REQ-43, E07-REQ-44 (R203, R211 to R214, R216, R218)', async () => {
    const context = await neighbours({ version: 8 }, { version: 11 });
    const { world, mine, pet, phone } = context;
    const row = await seedFriendship(mine, pet, 19, { version: 5, created_at: NOW - DAY });
    const before = await everythingKept();

    const { body } = await success(await sendDate(phone, pet.id, mine.id));

    const milestone = milestoneBetween(context, row);
    const after = await everythingKept();
    const [own] = await friendshipEggsOf(world.kid.id);
    expect(body.granted).toStrictEqual([
      { kind: 'egg', grantId: own?.id, speciesId: own?.content_id, reason: 'friendship' },
    ]);
    expect(body).toMatchObject({
      friendship: { level: 5, points: 21, crossFamily: true, nextEggAt: 50, leveledUp: true },
      interactions: { date: { used: 1, max: 1 } },
    });
    expect(Object.keys(body).sort()).toEqual(
      ['serverNow', 'carogotchi', 'own', 'friendship', 'granted', 'interactions'].sort(),
    );

    sameRows(after.grants, [...before.grants, ...milestone.grants]);
    expect(typesOf(after.activity)).toEqual([
      'interaction.date',
      'friendship.level_up',
      'egg.granted',
      'egg.granted',
    ]);
    expect(after.activity.slice(2)).toStrictEqual(milestone.facts);
    const [receipt] = after.receipts;
    expect(JSON.parse(String(receipt?.response))).toStrictEqual(body);
    // Whole: neither streak, stack, visit, security event nor `members.version`, and one use, of a date.
    expect(after).toEqual({
      ...before,
      receipts: [receipt],
      activity: after.activity,
      grants: after.grants,
      friendships: [
        { ...row, points: 21, level: 5, milestones_granted: 1, last_date_at: NOW, version: 6 },
      ],
      carogotchis: before.carogotchis.map((one) => ({
        ...one,
        happiness: 3440,
        version: Number(one.version) + 1,
      })),
      usage: [
        ...before.usage,
        { member_id: world.kid.id, usage_type: 'date', clan_day: clanDay(NOW), count: 1 },
      ],
    });
  });

  it('E07-REQ-36, E07-REQ-40, E07-REQ-44 (R204, R211, R214): from the other side, the same crossed', async () => {
    const context = await neighbours();
    const { world, mine, pet, phoneOf } = context;
    const row = await seedFriendship(mine, pet, 19);
    const own = await phoneOf('other');
    own.app.seed.value = 7;

    const { granted } = await dated(await sendDate(own, mine.id, pet.id));

    const milestone = milestoneBetween(context, row, {
      actor: { member: world.other, pet },
      other: { member: world.kid, pet: mine },
      seed: 7,
    });
    sameRows(await friendshipEggs(), milestone.grants);
    expect(await eggFacts()).toStrictEqual(milestone.facts);
    const [theirs] = await friendshipEggsOf(world.other.id);
    expect(granted.map((one) => (one as { grantId?: unknown }).grantId)).toEqual([theirs?.id]);
  });
});

describe('when there is one (R203, R204)', () => {
  it.each([
    // points, given, how the visited one is; points, level, whether it fills a heart, milestone, next
    [18, 0, 'sad', 19, 4, false, null, 20],
    [18, 0, 'sick', 19, 4, false, null, 20],
    [18, 0, 'well', 20, 5, true, 1, 50],
    [19, 0, 'sad', 20, 5, true, 1, 50],
    [19, 0, 'sick', 20, 5, true, 1, 50],
    [19, 0, 'well', 21, 5, true, 1, 50],
    [20, 1, 'well', 22, 5, false, null, 50],
    [21, 1, 'well', 23, 5, false, null, 50],
    [47, 1, 'well', 49, 5, false, null, 50],
    [48, 1, 'well', 50, 5, false, 2, 80],
    [49, 1, 'sick', 50, 5, false, 2, 80],
    [78, 2, 'well', 80, 5, false, 3, 110],
    [30, 0, 'well', 32, 5, false, 1, 50],
    [56, 0, 'well', 58, 5, false, 1, 80],
  ] as const)(
    'E07-REQ-35, E07-REQ-38: from %i with %i given and one that is %s: %i points',
    async (before, given, wellbeing, points, level, leveledUp, milestone, nextEggAt) => {
      const since = wellbeing === 'sad' ? { sad_since: NOW } : {};
      const context = await neighbours({}, { wellbeing, ...since });
      const { mine, pet, phone } = context;
      const row = await seedFriendship(mine, pet, before, { milestones_granted: given });

      const answer = await dated(await sendDate(phone, pet.id, mine.id));

      expect(answer.friendship).toEqual({ level, points, crossFamily: true, nextEggAt, leveledUp });
      expect(answer.granted).toHaveLength(milestone ? 1 : 0);
      expect(await friendships()).toEqual([
        { ...row, points, level, milestones_granted: milestone ?? given, version: 2 },
      ]);
      const wanted = milestone
        ? milestoneBetween(context, row, { number: milestone })
        : { grants: [], facts: [] };
      sameRows(await friendshipEggs(), wanted.grants);
      expect(await eggFacts()).toStrictEqual(wanted.facts);
    },
  );

  it('E07-REQ-35, E07-REQ-38 (R204): what is overdue comes one by one, whoever of the two has the date', async () => {
    const context = await neighbours();
    const { world, mine, pet, phone, phoneOf } = context;
    const row = await seedFriendship(mine, pet, 56, { milestones_granted: 0 });
    const own = await phoneOf('other');

    const answers = [
      await dated(await sendDate(phone, pet.id, mine.id)),
      await dated(await sendDate(own, mine.id, pet.id)),
      await dated(await sendDate(clockOf(phone, DAY), pet.id, mine.id)),
    ];

    expect(answers.map(({ granted }) => granted.length)).toEqual([1, 1, 0]);
    expect(answers[0]?.friendship).toMatchObject({ points: 58 });
    expect(await friendships()).toMatchObject([{ milestones_granted: 2 }]);
    for (const { id } of [world.kid, world.other]) {
      expect((await friendshipEggsOf(id)).map((egg) => egg.grant_key).sort()).toEqual([
        `friendship:${row.id}:1:${id}`,
        `friendship:${row.id}:2:${id}`,
      ]);
    }
  });

  it('E07-REQ-35: each pair has its own milestones', async () => {
    const context = await neighbours();
    const { world, mine, pet, phone } = context;
    const second = await seedBaby(world.kid.id, ROOMY);
    const untouched = await seedFriendship(second, pet, 30, { milestones_granted: 0 });
    const row = await seedFriendship(mine, pet, 10);

    expect((await dated(await sendDate(phone, pet.id, mine.id))).granted).toEqual([]);

    expect(await friendshipEggs()).toEqual([]);
    sameRows(await friendships(), [untouched, { ...row, points: 12, level: 3, version: 2 }]);
  });
});

describe('within a Family (R205)', () => {
  it.each([
    [18, 20, 5, true],
    [19, 21, 5, true],
    [20, 22, 5, false],
    [48, 50, 5, false],
    [78, 80, 5, false],
    [109, 111, 5, false],
  ])(
    'E07-REQ-37: from %i to %i: points and hearts, and never an egg',
    async (before, points, level, leveledUp) => {
      const { world, mine, phone } = await neighbours();
      const cousin = await seedBaby(world.tutor.id, ROOMY);
      const row = await seedFriendship(mine, cousin, before, { cross_family: 0 });
      const grants = await rows('grants');

      const answer = await dated(await sendDate(phone, cousin.id, mine.id));

      expect(answer.friendship).toEqual({
        level,
        points,
        crossFamily: false,
        nextEggAt: null,
        leveledUp,
      });
      expect(answer.granted).toEqual([]);
      expect(await rows('grants')).toEqual(grants);
      expect(await eggFacts()).toEqual([]);
      expect(await friendships()).toEqual([{ ...row, points, level, version: 2 }]);
    },
  );
});

describe('what does not matter (R206)', () => {
  it('E07-REQ-41: with both houses full: 200, and both eggs wait', async () => {
    const context = await neighbours();
    const { world, mine, pet, phone, phoneOf } = context;
    for (const { id } of [world.kid, world.other]) {
      for (let at = 1; at < HOME_MAX; at += 1) await seedAdult(id);
    }
    const row = await seedFriendship(mine, pet, 19);
    const members = await rows('members');

    expect((await dated(await sendDate(phone, pet.id, mine.id))).granted).toHaveLength(1);

    sameRows(await friendshipEggs(), milestoneBetween(context, row).grants);
    expect(await rows('members')).toEqual(members);
    for (const who of ['kid', 'other'] as const) {
      const [egg] = await friendshipEggsOf(world[who].id);
      const refused = await claimEgg(await phoneOf(who), String(egg?.id));
      expect(await told(refused), who).toEqual(stateChanged('home_full'));
    }
    expect((await friendshipEggs()).map(({ status }) => status)).toEqual(['pending', 'pending']);
  });

  it('E07-REQ-35 (R206): neither the Alegría, the streak, the commands left nor the dates of the other', async () => {
    const context = await neighbours(FULL, FULL);
    const { world, mine, pet, phone } = context;
    for (const { id } of [world.kid, world.other]) await seedUsage(id, DAILY_MAX);
    await seedUsage(world.other.id, 1, NOW, 'date');
    await forgetStreak(world.kid.id);
    await seedDaysInARow(world.other.id, 2, NOW);
    const streaks = await rows('streaks');
    const row = await seedFriendship(mine, pet, 19);

    expect((await dated(await sendDate(phone, pet.id, mine.id))).granted).toHaveLength(1);

    sameRows(await friendshipEggs(), milestoneBetween(context, row).grants);
    expect(await rows('streaks')).toEqual(streaks);
    expect((await rows('daily_usage')).filter((one) => one.usage_type === 'command')).toMatchObject(
      [{ count: DAILY_MAX }, { count: DAILY_MAX }],
    );
  });
});

describe('one batch (R213)', () => {
  it('E07-REQ-36: its guards, its statements and its facts, in their order', async () => {
    const context = await neighbours({ version: 4 }, { version: 7 });
    const { world, mine, pet, phone } = context;
    const row = await seedFriendship(mine, pet, 19, { version: 5 });
    const sent = recorded(phone);

    await dated(await sendDate(sent.phone, pet.id, mine.id));

    expect(sent.batches).toHaveLength(1);
    const [batch] = sent.batches;
    // Nothing counts who is at home, and nothing guards the key.
    expect(batch?.guards).toEqual([
      guards.memberActive(world.kid.id),
      guards.memberActive(world.other.id),
      guards.versionIs('carogotchis', mine.id, 4),
      guards.versionIs('carogotchis', pet.id, 7),
      guards.versionIs('friendships', row.id, 5),
      guards.usageBelow(world.kid.id, clanDay(NOW), LIMITS.date, 'date'),
    ]);
    const statements = batch?.statements ?? [];
    expect(statements.map(tableOf)).toEqual([
      'carogotchis',
      'carogotchis',
      'friendships',
      'grants',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(statements[3]?.params).toContain(`friendship:${row.id}:1:${world.kid.id}`);
    expect(statements[4]?.params).toContain(`friendship:${row.id}:1:${world.other.id}`);
    for (const at of [3, 4]) {
      expect(statements[at]?.sql, 'the unique key has to refuse it').not.toMatch(
        /ON\s+CONFLICT|OR\s+(IGNORE|REPLACE)/i,
      );
    }
    expect(batch?.facts?.map(({ type }) => type)).toEqual([
      'interaction.date',
      'friendship.level_up',
      'egg.granted',
      'egg.granted',
    ]);
    expect(batch?.facts?.slice(2).map(({ ownerMemberId }) => ownerMemberId)).toEqual([
      world.kid.id,
      world.other.id,
    ]);
  });

  it('E07-REQ-36: without a milestone, the batch is that of 7.1', async () => {
    const { mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 21);
    const sent = recorded(phone);

    await dated(await sendDate(sent.phone, pet.id, mine.id));

    expect(sent.batches[0]?.statements?.map(tableOf)).toEqual([
      'carogotchis',
      'carogotchis',
      'friendships',
      'daily_usage',
      'command_receipts',
    ]);
  });

  it('E07-REQ-36: if either egg or either fact cannot be saved, nothing is', async () => {
    const { world, mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 19);
    const before = await everythingKept();
    captureConsole();

    const refused = async (why: string) => {
      expect((await sendDate(phone, pet.id, mine.id)).status, why).toBeGreaterThanOrEqual(400);
      expect(await everythingKept(), why).toEqual(before);
    };
    for (const { id } of [world.kid, world.other]) {
      for (const [table, column] of [
        ['grants', 'member_id'],
        ['activity', 'owner_member_id'],
      ] as const) {
        const only = table === 'activity' ? "NEW.type = 'egg.granted' AND " : '';
        await testEnv.DB.prepare(
          `CREATE TRIGGER refuse_one BEFORE INSERT ON ${table} WHEN ${only}NEW.${column} = '${id}'
           BEGIN SELECT RAISE(ABORT, 'refused by the test'); END`,
        ).run();
        try {
          await refused(`${table} of ${id === world.kid.id ? 'the actor' : 'the other owner'}`);
        } finally {
          await testEnv.DB.prepare('DROP TRIGGER refuse_one').run();
        }
      }
    }
    await refusing('command_receipts', () => refused('the receipt'));
    // The control: with nothing in its way, it is saved.
    expect((await dated(await sendDate(phone, pet.id, mine.id))).granted).toHaveLength(1);
  });
});

describe('the facts (R213 to R215)', () => {
  it('E07-REQ-44: after what time had left to save, and dated as the date', async () => {
    const lastSaved = NOW - 3400 * MINUTE;
    const context = await neighbours({}, { ...FULL, last_updated_at: lastSaved });
    const { mine, pet, phone } = context;
    const row = await seedFriendship(mine, pet, 19);

    await dated(await sendDate(phone, pet.id, mine.id));

    const saved = await facts();
    expect(typesOf(saved)).toEqual([
      'carogotchi.became_sad',
      'carogotchi.became_sick',
      'interaction.date',
      'friendship.level_up',
      'egg.granted',
      'egg.granted',
    ]);
    expect(saved.slice(4)).toStrictEqual(milestoneBetween(context, row).facts);
  });

  it.each([
    ['own', 13 * 60, 0],
    ['the visited one', 0, 13 * 60],
  ])(
    'E07-REQ-44 (R211, R214): never before what was last saved of %s, while its row is of the request',
    async (_, own, visited) => {
      // The next Clan day: the row and the fact have each its own.
      const occurredAt = NOW + 13 * 60 * MINUTE;
      expect(clanDay(occurredAt), 'control').not.toBe(clanDay(NOW));
      const context = await neighbours(
        { last_updated_at: NOW + own * MINUTE },
        { last_updated_at: NOW + visited * MINUTE },
      );
      const { mine, pet, phone } = context;
      const row = await seedFriendship(mine, pet, 19);

      await dated(await sendDate(phone, pet.id, mine.id));

      const milestone = milestoneBetween(context, row, { occurredAt });
      expect(await eggFacts()).toStrictEqual(milestone.facts);
      sameRows(await friendshipEggs(), milestone.grants);
      expect(await dateFacts()).toMatchObject([{ occurred_at: occurredAt }]);
    },
  );

  it('E07-REQ-44 (R215): its payload has the four keys of the pair, and no other reason takes them', () => {
    const person = { memberId: crypto.randomUUID(), familyId: crypto.randomUUID() };
    const pair = {
      friendshipId: crypto.randomUUID(),
      milestone: 1,
      ownCarogotchiId: crypto.randomUUID(),
      otherCarogotchiId: crypto.randomUUID(),
    };
    const fact = (payload: object) =>
      newFact({
        type: 'egg.granted',
        // Any keys on purpose: the schema has to refuse them.
        payload: { speciesId: 'invented', ...payload } as { speciesId: string; reason: 'streak' },
        actor: person,
        owner: person,
        carogotchiId: null,
        origin: 'friendship',
        occurredAt: NOW,
        recordedAt: NOW,
      });

    expect(fact({ reason: 'friendship', ...pair }).payload).toEqual({
      speciesId: 'invented',
      reason: 'friendship',
      ...pair,
    });
    for (const key of Object.keys(pair)) {
      const { [key as 'milestone']: _, ...others } = pair;
      expect(() => fact({ reason: 'friendship', ...others }), key).toThrow();
      for (const reason of ['adoption', 'streak', 'evolve']) {
        const one = { [key]: pair[key as 'milestone'] };
        expect(() => fact({ reason, ...one }), `${reason}, ${key}`).toThrow();
      }
    }
    expect(() => fact({ reason: 'friendship', ...pair, name: 'Musgo' })).toThrow();
  });
});

describe('what is told of it (R217, R218)', () => {
  it('E07-REQ-43: nobody tells the actor that the other owner has one, nor which', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const row = await seedFriendship(mine, pet, 19);

    const { body } = await success(await sendDate(phone, pet.id, mine.id));

    const [theirs] = await friendshipEggsOf(world.other.id);
    expect(theirs).toBeDefined();
    const answers = [JSON.stringify(body)];
    for (const path of [
      pagePath(pet.id),
      '/api/carogotchis',
      `/api/members/${world.other.id}/carogotchis`,
      '/api/clan',
      '/api/carodex',
    ]) {
      answers.push(JSON.stringify((await success(await phone.get(path))).body));
    }
    for (const text of answers) {
      for (const secret of [theirs?.id, theirs?.content_id, row.id, 'milestone']) {
        expect(text).not.toContain(String(secret));
      }
    }
  });

  it('E07-REQ-43: a visit is as in 7.1, for both of them', async () => {
    const { mine, pet, phone, phoneOf } = await neighbours();
    await seedFriendship(mine, pet, 19);
    await dated(await sendDate(phone, pet.id, mine.id));

    const friendship = { level: 5, points: 21, nextEggAt: 50 };
    const page = await pageOf(phone, pet.id);
    expect(page.friendships).toStrictEqual([{ myCarogotchiId: mine.id, ...friendship }]);
    const theirs = await pageOf(await phoneOf('other'), mine.id);
    expect(theirs.friendships).toStrictEqual([{ myCarogotchiId: pet.id, ...friendship }]);
  });

  it('AD-16: no name is stored with it, and the log has the route and nothing else', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const row = await seedFriendship(mine, pet, 19);
    const logs = captureConsole();

    await dated(await sendDate(phone, pet.id, mine.id));

    const eggs = await friendshipEggs();
    expect(eggs).toHaveLength(2);
    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records).toHaveLength(1);
    const allowed: string[] = Object.values(LOG_KEYS);
    expect(Object.keys(records[0] ?? {}).filter((key) => !allowed.includes(key))).toEqual([]);
    for (const secret of [
      ...eggs.flatMap(({ id, content_id }) => [id, content_id]),
      row.id,
      world.kid.id,
      world.other.id,
      'friendship',
    ]) {
      expect(logs.text()).not.toContain(String(secret));
    }
    const text = JSON.stringify([eggs, await facts()]);
    const { kid, other, familyA, familyB } = world;
    for (const name of [
      kid.display_name,
      other.display_name,
      familyA.name,
      familyB.name,
      'Musgo',
      'Brisa',
    ]) {
      expect(text, name).not.toContain(name);
    }
  });
});

describe('the same `commandId` (R219)', () => {
  it('E07-REQ-43: the answer saved, with its egg, also once it is at home and once it has hatched', async () => {
    const { world, mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 19);
    const command = { commandId: newCommandId() };
    const again = async () => (await success(await sendDate(phone, pet.id, mine.id, command))).body;
    const first = await again();
    const [egg] = await friendshipEggsOf(world.kid.id);
    expect(first.granted).toMatchObject([{ grantId: egg?.id }]);

    expect(await again()).toStrictEqual(first);
    const { body } = await success(await claimEgg(phone, String(egg?.id)), 201);
    expect(await again()).toStrictEqual(first);
    const { id } = body.carogotchi as { id: string };
    await update('carogotchis', id, { warmth: 5 });
    await success(await hatch(phone, id));
    phone.app.seed.value = 1;
    const before = await everythingKept();
    expect(await again()).toStrictEqual(first);

    expect(await everythingKept()).toEqual(before);
    expect(await friendshipEggs()).toHaveLength(2);
    expect(await eggFacts()).toHaveLength(2);
  });

  it('E07-REQ-43: ten at once: two rows, two facts and one answer', async () => {
    const context = await neighbours();
    const { mine, pet, phone } = context;
    const row = await seedFriendship(mine, pet, 19);
    const command = { commandId: newCommandId() };

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => sendDate(phone, pet.id, mine.id, command)),
    );

    const bodies = [];
    for (const response of answers) bodies.push((await success(response)).body);
    for (const body of bodies) expect(body).toStrictEqual(bodies[0]);
    expect(bodies[0]?.granted).toHaveLength(1);
    const milestone = milestoneBetween(context, row);
    sameRows(await friendshipEggs(), milestone.grants);
    expect(await eggFacts()).toStrictEqual(milestone.facts);
    expect(await friendships()).toMatchObject([{ points: 21, milestones_granted: 1, version: 2 }]);
  });
});

describe('a refusal grants nothing (R220)', () => {
  it('E07-REQ-35, E07-REQ-41: at 19 points and at 20 with one overdue, for each reason', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const [sick, egg, asleep] = [
      await seedSick(world.kid.id),
      await seedCarogotchi(world.other.id),
      await seedBaby(world.other.id, { asleep: 1, energy: 100 }),
    ];
    await seedFriendship(sick, pet, 19);
    await seedFriendship(mine, egg, 19);
    await seedFriendship(mine, asleep, 20, { milestones_granted: 0 });

    await expectRefusedAs(() => sendDate(phone, pet.id, sick.id), stateChanged('own_unavailable'));
    await expectRefusedAs(() => sendDate(phone, egg.id, mine.id), stateChanged('egg'));
    await expectRefusedAs(() => sendDate(phone, asleep.id, mine.id), stateChanged('asleep'));
  });

  it('E07-REQ-35: the limit of the day leaves the pair at 19, and the date of the next day gives it', async () => {
    const context = await neighbours();
    const { world, mine, pet, phone } = context;
    const row = await seedFriendship(mine, pet, 19);
    await seedUsage(world.kid.id, 1, NOW, 'date');

    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), SPENT);

    expect(await friendships()).toEqual([row]);
    const later = clockOf(phone, DAY);
    later.app.seed.value = 2;
    expect((await dated(await sendDate(later, pet.id, mine.id))).granted).toHaveLength(1);
    const now = NOW + DAY;
    sameRows(await friendshipEggs(), milestoneBetween(context, row, { seed: 2, now }).grants);
  });

  it('E07-REQ-41 (R217): nobody asks for an egg, chooses its Species nor says whose it is', async () => {
    const { world, mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 19);
    const body = { commandId: newCommandId(), memberId: world.kid.id, withCarogotchiId: mine.id };
    for (const more of [
      { speciesId: friendshipSpecies(nextSeed(0)) },
      { seed: 1 },
      { granted: [] },
      { milestone: 2 },
    ]) {
      await expectRefusedAs(() => phone.post(`${pagePath(pet.id)}/date`, { ...body, ...more }), {
        status: 422,
        code: 'validation_failed',
        details: { fields: Object.keys(more) },
      });
    }
  });
});

it('E07-REQ-38 (R217): the eggs that either had, waiting or at home, stay as they were', async () => {
  const context = await neighbours();
  const { world, mine, pet, phone, phoneOf } = context;
  const row = await seedFriendship(mine, pet, 48);
  const old = await Promise.all(
    [world.kid, world.other].map(({ id }) =>
      testEnv.DB.prepare(
        `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, carogotchi_id,
           clan_day, created_at, delivered_at, version)
         VALUES (?, ?, ?, 'egg', ?, 'friendship', 'pending', NULL, ?, ?, NULL, 1) RETURNING *`,
      )
        .bind(
          crypto.randomUUID(),
          `friendship:${row.id}:1:${id}`,
          id,
          friendshipSpecies(0),
          clanDay(NOW - DAY),
          NOW - DAY,
        )
        .first<Record<string, string | number | null>>(),
    ),
  );

  await dated(await sendDate(phone, pet.id, mine.id));

  const held = [friendshipSpecies(0)];
  sameRows(await friendshipEggs(), [
    ...old,
    ...milestoneBetween(context, row, { number: 2, held: { actor: held, other: held } }).grants,
  ]);
  for (const who of ['kid', 'other'] as const) {
    expect((await listed(await phoneOf(who))).pendingEggs, who).toHaveLength(2);
  }
  expect((await stored(mine.id)).version).toBe(2);
  expect(await rowById('grants', String(old[0]?.id))).toEqual(old[0]);
});
