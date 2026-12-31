/** `POST /api/carogotchis/{id}/date`: what it does, answers and saves (R138 to R144 and R156 to R161). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clockOf,
  DAY,
  MINUTE,
  NOW,
  overtaken,
  reading,
  recorded,
  setUp,
  stats,
  tableOf,
} from '../collection/setup';
import { refusing } from '../items/setup';
import { cared, listed, success } from '../support/adoption';
import { factLines, idsOf, NEGLECT } from '../support/care';
import {
  FULL,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  MINUTES_TO_GROW,
  newCommandId,
  seedBaby,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import {
  dated,
  dateFacts,
  everythingKept,
  expectRefusedAs,
  friendships,
  HIGHER_ID,
  invalid,
  LOWER_ID,
  levelUpFacts,
  neighbours,
  pairOf,
  ROOMY,
  seedFriendship,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rowById, rows, update } from '../support/inspect';
import { forgetItemGrants, seedStack } from '../support/items';
import { clanDay, guards, LOG_KEYS } from '../support/seams';
import {
  emoted,
  gifted,
  helped,
  LIMITS,
  pageOf,
  pagePath,
  seedSick,
  sendEmote,
  sendGift,
  sendHelp,
  told,
} from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HALF = stats(5000, 5000, 5000, 5000);
const ALL_OK = { feed: 'ok', clean: 'ok', cheer: 'ok' } as const;

const petRow = async (id: string) => {
  const row = await rowById('carogotchis', id);
  if (!row) throw new Error('the Carogotchi is gone');
  return row;
};
const happinessOf = async (id: string) => (await petRow(id)).happiness;

describe('the first date of a pair, column by column', () => {
  it('E07-REQ-06, E07-REQ-09, E07-REQ-10, E07-REQ-17, E07-REQ-18 (R142, R143, R156 to R160)', async () => {
    const { world, mine, pet, phone } = await neighbours({ version: 8 }, { version: 11 });
    const { kid, other, familyA, familyB } = world;
    // Nobody has a streak, an item won nor an egg: what a date adds of them would be seen.
    for (const { id } of [kid, other]) {
      await forgetStreak(id);
      await forgetItemGrants(id);
    }
    for (const { id } of [mine, pet]) await forgetEvolveEgg(id);
    await seedUsage(kid.id, 1, NOW, 'help');
    await seedUsage(kid.id, 2, NOW, 'emote');
    const before = await everythingKept();
    const commandId = newCommandId();

    const { body } = await success(await sendDate(phone, pet.id, mine.id, { commandId }));

    const viewOf = (row: typeof mine, version: number) => ({
      id: row.id,
      ownerId: row.member_id,
      speciesId: row.species_id,
      stage: 'baby',
      name: row.name,
      wellbeing: 'well',
      asleep: false,
      stats: stats(3000, 3000, 3440, 5000),
      meters: stats(3, 3, 3, 4),
      egg: null,
      hatchReady: false,
      evolveReady: false,
      resting: false,
      version,
    });
    expect(body).toStrictEqual({
      serverNow: NOW,
      carogotchi: viewOf(pet, 12),
      own: {
        ...viewOf(mine, 9),
        actions: {
          warm: 'not_egg',
          feed: 'ok',
          clean: 'ok',
          play: 'ok',
          sleep: 'ok',
          wake: 'awake',
          heal: 'not_sick',
        },
      },
      friendship: { level: 0, points: 2, crossFamily: true, nextEggAt: 20, leveledUp: false },
      granted: [],
      interactions: {
        help: { used: 1, max: 3, kinds: ALL_OK },
        gift: { used: 0, max: 1 },
        emote: { used: 2, max: 5 },
        date: { used: 1, max: 1 },
      },
    });

    const after = await everythingKept();
    const [receipt] = after.receipts;
    expect(receipt).toMatchObject({ command_id: commandId, status: 200, created_at: NOW });
    expect(JSON.parse(String(receipt?.response))).toStrictEqual(body);
    // Whole: neither streak, grant, item, visit, security event nor `members.version` (R160).
    expect(after).toEqual({
      ...before,
      receipts: [receipt],
      activity: after.activity,
      friendships: after.friendships,
      carogotchis: before.carogotchis.map((row) => ({
        ...row,
        happiness: 3440,
        version: Number(row.version) + 1,
      })),
      usage: expect.arrayContaining([
        ...before.usage,
        { member_id: kid.id, usage_type: 'date', clan_day: clanDay(NOW), count: 1 },
      ]),
    });
    expect(after.usage).toHaveLength(before.usage.length + 1);
    expect(after.friendships).toStrictEqual([
      {
        id: expect.stringMatching(UUID_V4),
        ...pairOf(mine, pet),
        cross_family: 1,
        points: 2,
        level: 0,
        milestones_granted: 0,
        created_at: NOW,
        last_date_at: NOW,
        version: 1,
      },
    ]);
    expect(after.activity, 'and neither `visit.made`, `care.performed` nor a help').toEqual([
      {
        seq: expect.any(Number),
        id: expect.stringMatching(UUID_V4),
        type: 'interaction.date',
        actor_member_id: kid.id,
        actor_family_id: familyA.id,
        carogotchi_id: pet.id,
        other_carogotchi_id: mine.id,
        owner_member_id: other.id,
        owner_family_id: familyB.id,
        origin: null,
        clan_day: clanDay(NOW),
        occurred_at: NOW,
        recorded_at: NOW,
        payload: { points: 2, level: 0 },
      },
    ]);
  });

  it.each([
    ['the one that goes', LOWER_ID, HIGHER_ID],
    ['the visited one', HIGHER_ID, LOWER_ID],
  ])('E07-REQ-09 (R156): the lower id goes first: that of %s', async (_, mineId, petId) => {
    const { mine, pet, phone } = await neighbours({ id: mineId }, { id: petId });

    await dated(await sendDate(phone, pet.id, mine.id));

    expect(await friendships()).toMatchObject([
      { carogotchi_a_id: LOWER_ID, carogotchi_b_id: HIGHER_ID },
    ]);
    // The fact is not in that order: who is visited does not change.
    expect(await dateFacts()).toMatchObject([
      { carogotchi_id: petId, other_carogotchi_id: mineId },
    ]);
  });

  it('E07-REQ-09, E07-REQ-10 (R142): within a Family, there is no next egg', async () => {
    const { world, mine, phone } = await neighbours();
    const cousin = await seedBaby(world.tutor.id, ROOMY);

    const { friendship } = await dated(await sendDate(phone, cousin.id, mine.id));

    expect(friendship).toEqual({
      level: 0,
      points: 2,
      crossFamily: false,
      nextEggAt: null,
      leveledUp: false,
    });
    expect(await friendships()).toMatchObject([{ cross_family: 0, points: 2 }]);
  });
});

describe('a later date', () => {
  it('E07-REQ-09, E07-REQ-19 (R142, R156, R159): one that fills a heart, whole', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const { kid, other, familyA, familyB } = world;
    const start = NOW - 3 * DAY;
    const row = await seedFriendship(mine, pet, 3, {
      created_at: start,
      last_date_at: start + DAY,
      version: 6,
    });

    const answer = await dated(await sendDate(phone, pet.id, mine.id));

    expect(answer.friendship).toEqual({
      level: 1,
      points: 5,
      crossFamily: true,
      nextEggAt: 20,
      leveledUp: true,
    });
    expect(await friendships()).toEqual([
      { ...row, points: 5, level: 1, last_date_at: NOW, version: 7 },
    ]);
    const common = {
      actor_member_id: kid.id,
      actor_family_id: familyA.id,
      carogotchi_id: pet.id,
      other_carogotchi_id: mine.id,
      owner_member_id: other.id,
      owner_family_id: familyB.id,
      origin: null,
      clan_day: clanDay(NOW),
      occurred_at: NOW,
      recorded_at: NOW,
      seq: expect.any(Number),
      id: expect.stringMatching(UUID_V4),
    };
    expect(await facts()).toEqual([
      { ...common, type: 'interaction.date', payload: { points: 5, level: 1 } },
      { ...common, type: 'friendship.level_up', payload: { level: 1 } },
    ]);
  });

  it.each([
    // points before, how the visited one is, points, level, whether it fills a heart, next egg
    [0, 'well', 2, 0, false, 20],
    [2, 'well', 4, 1, true, 20],
    [3, 'sick', 4, 1, true, 20],
    [4, 'well', 6, 1, false, 20],
    [6, 'sick', 7, 1, false, 20],
    [18, 'sick', 19, 4, false, 20],
    [18, 'well', 20, 5, true, 50],
    [19, 'well', 21, 5, true, 50],
    [20, 'well', 22, 5, false, 50],
    [48, 'well', 50, 5, false, 80],
    [57, 'sick', 58, 5, false, 80],
  ] as const)(
    'E07-REQ-02 to E07-REQ-05, E07-REQ-19 (R142): from %i with one that is %s, to %i',
    async (before, wellbeing, points, level, leveledUp, nextEggAt) => {
      const { mine, pet, phone } = await neighbours({}, { wellbeing });
      // With its eggs given for long: those that a date gives are of story 7.2.
      await seedFriendship(mine, pet, before, { milestones_granted: 9 });
      const grants = await rows('grants');

      const answer = await dated(await sendDate(phone, pet.id, mine.id));

      expect(answer.friendship).toEqual({ level, points, crossFamily: true, nextEggAt, leveledUp });
      expect(answer.granted).toEqual([]);
      expect(await rows('grants')).toEqual(grants);
      expect(await friendships()).toMatchObject([{ points, level, milestones_granted: 9 }]);
      expect((await dateFacts()).map(({ payload }) => payload)).toStrictEqual([{ points, level }]);
      expect((await levelUpFacts()).map(({ payload }) => payload)).toStrictEqual(
        leveledUp ? [{ level }] : [],
      );
    },
  );

  it('E07-REQ-10 (R142): the hearts are those of the points, whatever the column says', async () => {
    const { mine, pet, phone } = await neighbours();
    // As if `pointsPerLevel` had been another one: the column says 4 and the points, 1.
    await seedFriendship(mine, pet, 5, { level: 4 });

    const { friendship } = await dated(await sendDate(phone, pet.id, mine.id));

    expect(friendship).toMatchObject({ points: 7, level: 1, leveledUp: false });
    expect(await friendships()).toMatchObject([{ points: 7, level: 1 }]);
    expect(await levelUpFacts()).toEqual([]);
  });

  it('E07-REQ-09 (R156): it leaves `created_at`, `cross_family` and `milestones_granted` alone', async () => {
    const { mine, pet, phone } = await neighbours();
    // `cross_family` is fixed as the row is created, so not even a wrong one is put right.
    const row = await seedFriendship(mine, pet, 22, {
      cross_family: 0,
      milestones_granted: 1,
      created_at: NOW - DAY,
    });

    await dated(await sendDate(phone, pet.id, mine.id));

    expect(await friendships()).toEqual([
      { ...row, points: 24, level: 5, last_date_at: NOW, version: 2 },
    ]);
  });

  it('E07-REQ-09 (R156): from both sides it is the same row, and each owner has their own date', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    const own = await phoneOf('other');

    const first = await dated(await sendDate(phone, pet.id, mine.id));
    const second = await dated(await sendDate(own, mine.id, pet.id));

    expect(first.friendship).toMatchObject({ points: 2, level: 0, leveledUp: false });
    expect(second.friendship).toMatchObject({ points: 4, level: 1, leveledUp: true });
    expect(second.own.id).toBe(pet.id);
    expect(await friendships()).toMatchObject([{ ...pairOf(mine, pet), points: 4, version: 2 }]);
    expect(await rows('daily_usage')).toHaveLength(2);
    expect(await dateFacts()).toMatchObject([
      { actor_member_id: world.kid.id, carogotchi_id: pet.id, other_carogotchi_id: mine.id },
      { actor_member_id: world.other.id, carogotchi_id: mine.id, other_carogotchi_id: pet.id },
    ]);
  });

  it('E07-REQ-09: each pair has its own points', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const [second, third] = [await seedBaby(world.kid.id, ROOMY), await seedBaby(world.other.id)];
    const others = [
      await seedFriendship(second, pet, 9),
      await seedFriendship(mine, third, 13),
      await seedFriendship(second, third, 17),
    ];

    expect((await dated(await sendDate(phone, pet.id, mine.id))).friendship.points).toBe(2);

    const found = await friendships();
    expect(found).toHaveLength(4);
    for (const row of others) expect(found).toContainEqual(row);
  });
});

describe('the Alegría of both (R138, R139)', () => {
  /** With the content the cap is 5760: the last value that is not a full meter (R127). */
  it.each([
    [1000, 2440],
    [4319, 5759],
    [4320, 5760],
    [4321, 5760],
    [5000, 5760],
    [5760, 5760],
    [5761, 5761],
    [6500, 6500],
    [7200, 7200],
  ])(
    'E07-REQ-06 (D-E07-12): from %i to %i, own and visited, and all the rest is the same',
    async (happiness, left) => {
      const wellbeing =
        happiness <= 1440 ? ({ wellbeing: 'sad', sad_since: NOW - MINUTE } as const) : {};
      for (const which of ['own', 'visited'] as const) {
        await resetDatabase();
        const seed = { ...HALF, happiness, ...wellbeing };
        const { world, mine, pet, phone, phoneOf } = await neighbours(
          which === 'own' ? seed : {},
          which === 'visited' ? seed : {},
        );

        const answer = await dated(await sendDate(phone, pet.id, mine.id));

        const [view, row, owner] =
          which === 'own'
            ? [answer.own, mine, await phoneOf('kid')]
            : [answer.carogotchi, pet, await phoneOf('other')];
        expect(view, which).toMatchObject({ stats: { happiness: left }, version: 2 });
        expect(await petRow(row.id), which).toEqual({
          ...row,
          happiness: left,
          wellbeing: 'well',
          sad_since: null,
          version: 2,
        });
        // One that was sad is worth 1, although it is not any more (R137). How own is does not count.
        const points = which === 'visited' && happiness <= 1440 ? 1 : 2;
        expect(answer.friendship.points, which).toBe(points);
        expect(answer.interactions.date).toEqual({ used: 1, max: 1 });
        expect(await friendships()).toHaveLength(1);
        expect(await dateFacts()).toHaveLength(1);
        expect(world.kid.id).not.toBe(world.other.id);
        // Its owner can still play, unless the meter was full before the date.
        const played = await takeCare(owner, row.id, 'play');
        if (happiness <= 5760) await cared(played);
        else expect(await told(played)).toEqual(stateChanged('not_needed'));
      }
    },
  );

  it('E07-REQ-06 (D-E07-12): both full, within a Family too', async () => {
    const { world, phoneOf } = await setUp();
    const mine = await seedBaby(world.kid.id, FULL);
    const cousin = await seedBaby(world.tutor.id, FULL);

    const answer = await dated(await sendDate(await phoneOf('kid'), cousin.id, mine.id));

    expect(answer.friendship.points).toBe(2);
    for (const { id } of [mine, cousin]) {
      expect(await petRow(id)).toMatchObject({ happiness: 7200, version: 2 });
    }
  });
});

describe('how they are left (R137, R140)', () => {
  it('E07-REQ-06: one that is sick goes on so, and it is not a help', async () => {
    const { world, mine, phone } = await neighbours();
    const pet = await seedSick(world.other.id, { sick_help_count: 2 });

    const answer = await dated(await sendDate(phone, pet.id, mine.id));

    expect(answer.friendship.points).toBe(1);
    expect(await petRow(pet.id)).toEqual({ ...pet, happiness: 1440, version: 2 });
    expect((await facts()).map((fact) => (fact as { type?: unknown }).type)).toEqual([
      'interaction.date',
    ]);
  });

  it('E07-REQ-06: with another stat low, it goes on sad since the same instant', async () => {
    const since = NOW - 100 * MINUTE;
    const low = { food: 100, happiness: 100, wellbeing: 'sad', sad_since: since } as const;
    const { mine, pet, phone } = await neighbours(low, low);

    const answer = await dated(await sendDate(phone, pet.id, mine.id));

    expect(answer.friendship.points).toBe(1);
    for (const row of [mine, pet]) {
      expect(await petRow(row.id)).toEqual({ ...row, happiness: 1540, version: 2 });
    }
  });
});

describe('the answer (R142, R143)', () => {
  it('E07-REQ-10: is what each of them reads next', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours(
      { growth_minutes: MINUTES_TO_GROW },
      { growth_minutes: MINUTES_TO_GROW, food: 6000 },
    );
    await seedUsage(world.kid.id, 1, NOW, 'gift');

    const { body } = await success(await sendDate(phone, pet.id, mine.id));
    const answer = body as unknown as Awaited<ReturnType<typeof dated>>;

    const page = await pageOf(phone, pet.id);
    expect(answer.carogotchi).toStrictEqual(page.carogotchi);
    expect(answer.carogotchi).not.toHaveProperty('actions');
    expect(answer.carogotchi).toStrictEqual((await reading(pet.id, NOW))?.carogotchi);
    expect(answer.interactions).toEqual(page.interactions);
    expect(answer.interactions.help.kinds.feed).toBe('not_needed');
    const listedOwn = (await listed(phone)).carogotchis.find(({ id }) => id === mine.id);
    expect(answer.own).toEqual(listedOwn);
    expect(Object.keys(answer.own.actions)).toHaveLength(7);
    expect(answer.own.evolveReady).toBe(true);
    const { leveledUp: _, crossFamily, ...friendship } = answer.friendship;
    expect(page.friendships).toEqual([{ myCarogotchiId: mine.id, ...friendship }]);
    expect(page.crossFamily).toBe(crossFamily);
    // Its owner sees the points in their own visit, and nobody tells them who it was.
    const theirs = await pageOf(await phoneOf('other'), mine.id);
    expect(theirs.friendships).toEqual([{ myCarogotchiId: pet.id, ...friendship }]);
  });

  it('E07-REQ-10 (R142): there are no `transitions`, and `granted` is always there', async () => {
    const { mine, pet, phone } = await neighbours();
    const { body } = await success(await sendDate(phone, pet.id, mine.id));
    expect(Object.keys(body).sort()).toEqual(
      ['serverNow', 'carogotchi', 'own', 'friendship', 'granted', 'interactions'].sort(),
    );
  });
});

describe('the batch (R157)', () => {
  it.each([
    ['the first one', undefined],
    ['a later one, that fills a heart', 3],
  ])(
    'E07-REQ-17: %s: its guards, its statements and its facts, in their order',
    async (_, points) => {
      const { world, mine, pet, phone } = await neighbours({ version: 4 }, { version: 7 });
      const row =
        points === undefined ? undefined : await seedFriendship(mine, pet, points, { version: 5 });
      const sent = recorded(phone);

      await dated(await sendDate(sent.phone, pet.id, mine.id));

      expect(sent.batches).toHaveLength(1);
      const [batch] = sent.batches;
      expect(batch?.guards).toEqual([
        guards.memberActive(world.kid.id),
        guards.memberActive(world.other.id),
        guards.versionIs('carogotchis', mine.id, 4),
        guards.versionIs('carogotchis', pet.id, 7),
        ...(row ? [guards.versionIs('friendships', row.id, 5)] : []),
        guards.usageBelow(world.kid.id, clanDay(NOW), LIMITS.date, 'date'),
      ]);
      const statements = batch?.statements ?? [];
      expect(statements.map(tableOf)).toEqual([
        'carogotchis',
        'carogotchis',
        'friendships',
        'daily_usage',
        'command_receipts',
      ]);
      expect(statements[0]?.params).toContain(mine.id);
      expect(statements[1]?.params).toContain(pet.id);
      expect(statements[2]?.sql).toMatch(row ? /^\s*UPDATE\b/i : /^\s*INSERT\b/i);
      expect(statements[2]?.sql, 'a pair that is there already has to start again').not.toMatch(
        /ON\s+CONFLICT/i,
      );
      expect(batch?.facts?.map(({ type }) => type)).toEqual(
        row ? ['interaction.date', 'friendship.level_up'] : ['interaction.date'],
      );
    },
  );

  it.each([undefined, 3])(
    'E07-REQ-17: if any part of it cannot be saved, nothing is (from %s points)',
    async (points) => {
      const { mine, pet, phone } = await neighbours();
      if (points !== undefined) await seedFriendship(mine, pet, points);
      const before = await everythingKept();
      captureConsole();

      const pairs = ['friendships', points === undefined ? 'INSERT' : 'UPDATE'] as const;
      for (const [table, event] of [
        ['activity', 'INSERT'],
        ['command_receipts', 'INSERT'],
        ['daily_usage', 'INSERT'],
        ['carogotchis', 'UPDATE'],
        pairs,
      ] as const) {
        await refusing(
          table,
          async () => {
            expect((await sendDate(phone, pet.id, mine.id)).status).toBeGreaterThanOrEqual(400);
          },
          event,
        );
        expect(await everythingKept(), table).toEqual(before);
      }
      // The control: with nothing in its way, it is saved.
      await dated(await sendDate(phone, pet.id, mine.id));
    },
  );
});

describe('what time had left to save (R157 to R159)', () => {
  /** Sad 80 minutes ago and not sick yet: it can go. */
  const OWN_FROM = NOW - 2000 * MINUTE;
  /** Sad and then sick, 40 minutes ago. */
  const VISITED_FROM = NOW - 3400 * MINUTE;

  it('E07-REQ-17: of both, goes first, of nobody, and with its own owner and minute', async () => {
    const { world, mine, pet, phone } = await neighbours(
      { ...FULL, last_updated_at: OWN_FROM },
      { ...FULL, last_updated_at: VISITED_FROM },
    );
    const { kid, other, familyA, familyB } = world;

    const answer = await dated(await sendDate(phone, pet.id, mine.id));

    // How it is now is what counts, and not how it was saved.
    expect(answer.friendship.points).toBe(1);
    const ofOwn = [NEGLECT.sad(OWN_FROM)];
    const ofVisited = [NEGLECT.sad(VISITED_FROM), NEGLECT.sick(VISITED_FROM)];
    const line = (actor: string | null, at: number, type: string, payload: object) => ({
      type,
      actor,
      at,
      recorded: NOW,
      payload,
    });
    const LOW = { stats: ['food', 'happiness'] };
    expect(await factLines()).toEqual([
      line(null, OWN_FROM + 1920 * MINUTE, 'carogotchi.became_sad', LOW),
      line(null, VISITED_FROM + 1920 * MINUTE, 'carogotchi.became_sad', LOW),
      line(null, VISITED_FROM + 3360 * MINUTE, 'carogotchi.became_sick', {}),
      line(kid.id, NOW, 'interaction.date', { points: 1, level: 0 }),
    ]);
    const saved = (await facts()) as Record<string, unknown>[];
    expect(saved.slice(0, 3).map(({ id }) => id)).toEqual([
      ...idsOf(mine.id, ofOwn),
      ...idsOf(pet.id, ofVisited),
    ]);
    const owned = (row: { id: string }, member: { id: string }, family: { id: string }) => ({
      actor_family_id: null,
      carogotchi_id: row.id,
      other_carogotchi_id: null,
      owner_member_id: member.id,
      owner_family_id: family.id,
    });
    expect(saved.slice(0, 3)).toMatchObject([
      owned(mine, kid, familyA),
      owned(pet, other, familyB),
      owned(pet, other, familyB),
    ]);
    // Its food is low too, so own goes on sad since the minute in which it got so.
    expect(await petRow(mine.id)).toMatchObject({
      wellbeing: 'sad',
      sad_since: OWN_FROM + 1920 * MINUTE,
      last_updated_at: NOW,
      version: 2,
    });
    expect(await petRow(pet.id)).toMatchObject({
      wellbeing: 'sick',
      happiness: 1440,
      sick_help_count: 0,
      last_updated_at: NOW,
      version: 2,
    });
    // Told once: the next command has nothing left to save.
    expect(await happinessOf(mine.id)).toBe(7200 - 2000 * 3 + 1440);
  });

  it('E07-REQ-14, E07-REQ-15 (R152): a refusal does not save it', async () => {
    const { mine, pet, phone } = await neighbours(
      { ...FULL, last_updated_at: OWN_FROM },
      { ...FULL, asleep: 1, energy: 100, last_updated_at: NOW - 60 * MINUTE },
    );
    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), stateChanged('asleep'));
    await update('carogotchis', mine.id, { last_updated_at: VISITED_FROM });
    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), stateChanged('own_unavailable'));
  });

  it.each([
    ['own', 5, 0],
    ['the visited one', 0, 5],
    ['both, and own is further', 9, 5],
    ['both, and the visited one is further', 5, 9],
  ])(
    'E07-REQ-18, E07-REQ-19 (R159): never before what was last saved of %s',
    async (_, own, visited) => {
      const ahead = NOW + Math.max(own, visited) * MINUTE;
      const { mine, pet, phone } = await neighbours(
        { last_updated_at: NOW + own * MINUTE },
        { last_updated_at: NOW + visited * MINUTE },
      );
      await seedFriendship(mine, pet, 3);

      expect((await dated(await sendDate(phone, pet.id, mine.id))).serverNow).toBe(NOW);

      expect(await factLines()).toMatchObject([
        { type: 'interaction.date', at: ahead, recorded: NOW },
        { type: 'friendship.level_up', at: ahead, recorded: NOW },
      ]);
      // The row of the pair has the instant of the request (R156).
      expect(await friendships()).toMatchObject([{ last_date_at: NOW }]);
    },
  );
});

describe('what it is not (R159, R160)', () => {
  it('E07-REQ-18: it does not hatch, rest, feed nor heal, and only it says who went', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    await seedStack(world.kid.id, 'baya', 1);
    await dated(await sendDate(phone, pet.id, mine.id));
    await helped(await sendHelp(phone, pet.id, 'cheer'));
    await gifted(await sendGift(phone, pet.id, 'baya'));
    await emoted(await sendEmote(phone, pet.id));
    await cared(await takeCare(await phoneOf('other'), pet.id, 'clean'));

    const others = (await facts()) as Record<string, unknown>[];
    expect(others.length).toBeGreaterThanOrEqual(5);
    for (const fact of others) {
      expect(fact.other_carogotchi_id, String(fact.type)).toBe(
        fact.type === 'interaction.date' ? mine.id : null,
      );
    }
  });
});

describe('an answer without `interactions.date` (R144)', () => {
  it('E07-REQ-10: a receipt that a help saved before E07 is given back as it was', async () => {
    const { world, pet, phone } = await neighbours({}, { food: 0, wellbeing: 'sick' });
    const command = { commandId: newCommandId() };
    const { body } = await success(await sendHelp(phone, pet.id, 'feed', command));
    const { date: _, ...interactions } = body.interactions as Record<string, unknown>;
    const old = { ...body, interactions };
    expect(body.interactions, 'the control').toHaveProperty('date');
    await testEnv.DB.prepare('UPDATE command_receipts SET response = ? WHERE command_id = ?')
      .bind(JSON.stringify(old), command.commandId)
      .run();
    await seedUsage(world.kid.id, 1, NOW, 'date');

    const again = await success(await sendHelp(phone, pet.id, 'feed', command));

    expect(again.body).toStrictEqual(old);
  });
});

describe('what is told of it', () => {
  it('E07-REQ-18: its owner is not told who it was, nor that there was a date', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    await dated(await sendDate(phone, pet.id, mine.id));

    const own = await phoneOf('other');
    for (const path of [
      '/api/carogotchis',
      '/api/items',
      '/api/carodex',
      '/api/me',
      pagePath(pet.id),
    ]) {
      const text = JSON.stringify((await success(await own.get(path))).body);
      for (const secret of [world.kid.id, world.kid.display_name, mine.id, 'interaction.date']) {
        expect(text, `${path}: ${secret}`).not.toContain(secret);
      }
    }
    // What they do see is how it is left.
    const [seen] = (await listed(own)).carogotchis;
    expect(seen).toMatchObject({ id: pet.id, version: 2, stats: { happiness: 3440 } });
  });

  it('AD-16: no name is stored with it, but those of the two in the receipt', async () => {
    const { world, mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 3);
    await dated(await sendDate(phone, pet.id, mine.id));

    const { kid, other, familyA, familyB } = world;
    const people = [kid.display_name, other.display_name, familyA.name, familyB.name];
    const receipts = JSON.stringify(await rows('command_receipts'));
    for (const name of people) expect(receipts, name).not.toContain(name);
    const text = JSON.stringify([await facts(), await rows('daily_usage'), await friendships()]);
    for (const name of [...people, 'Musgo', 'Brisa']) expect(text, name).not.toContain(name);
  });

  it('AD-16: the log has the route and nothing else, whatever it answers', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const commandId = newCommandId();
    const logs = captureConsole();

    const answers = [
      await sendDate(phone, pet.id, mine.id, { commandId }),
      await sendDate(phone, pet.id, mine.id, { commandId }),
      await sendDate(phone, pet.id, mine.id),
      await sendDate(phone, mine.id, mine.id),
      await sendDate(phone, 'nope', mine.id),
      await sendDate(phone, pet.id, pet.id),
      await sendDate(phone, pet.id, 'Musgo'),
    ];

    expect(answers.map(({ status }) => status)).toEqual([200, 200, 409, 403, 404, 403, 422]);
    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records).toHaveLength(7);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
      expect(String(record[LOG_KEYS.route])).toMatch(/^(POST )?\/api\/carogotchis\/:id\/date$/);
    }
    const text = logs.text();
    for (const secret of [
      ...[mine, pet, world.kid, world.other, world.familyA, world.familyB].map(({ id }) => id),
      commandId,
      'Musgo',
      'Brisa',
      'withCarogotchiId',
      world.kid.display_name,
      world.other.display_name,
      world.familyA.name,
      world.familyB.name,
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });
});

it('E07-REQ-09, E07-REQ-16: a date each day, for ten days: the pace of the design', async () => {
  const { mine, pet, phone } = await neighbours();
  const seen = [];
  for (let day = 0; day < 10; day += 1) {
    // Each day they are as on the first one: this is about the points.
    for (const row of [mine, pet]) {
      const { id, version: _, ...asSeeded } = row;
      await update('carogotchis', id, { ...asSeeded, last_updated_at: NOW + day * DAY });
    }
    const { friendship } = await dated(await sendDate(clockOf(phone, day * DAY), pet.id, mine.id));
    seen.push([friendship.points, friendship.level, friendship.nextEggAt]);
  }
  expect(seen).toEqual([
    [2, 0, 20],
    [4, 1, 20],
    [6, 1, 20],
    [8, 2, 20],
    [10, 2, 20],
    [12, 3, 20],
    [14, 3, 20],
    [16, 4, 20],
    [18, 4, 20],
    [20, 5, 50],
  ]);
  expect(await friendships()).toMatchObject([
    { points: 20, level: 5, created_at: NOW, last_date_at: NOW + 9 * DAY, version: 10 },
  ]);
  expect(await levelUpFacts()).toHaveLength(5);
});

it('E07-REQ-17 (R157): what it answers is over what it read last, and not first', async () => {
  const { mine, pet, phone } = await neighbours();
  const slow = overtaken(phone, () =>
    update('carogotchis', pet.id, { happiness: 100, version: 2 }),
  );

  const { carogotchi } = await dated(await sendDate(slow.phone, pet.id, mine.id));

  expect(slow.guardedBatches()).toBe(2);
  expect(carogotchi).toMatchObject({ stats: { happiness: 1540 }, version: 3 });
  // Nothing refers to a field that a date does not have.
  expect(await told(await sendDate(phone, pet.id, 'Musgo'))).toEqual(invalid('withCarogotchiId'));
});
