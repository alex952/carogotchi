/** What the ranking counts (CONTRACTS-8.3.md, R390, R391, R393 to R397, R420 and R421). */
import { type ActivityType, activityPayloadSchemas } from '@caromagotchi/contracts/activity';
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  adopt,
  bringHome,
  claimEgg,
  evolve,
  facts,
  hatch,
  newCommandId,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { ROOMY, sendDate } from '../support/friendship';
import { update } from '../support/inspect';
import { seedStack, takeCareWith } from '../support/items';
import { seedMember } from '../support/seed';
import { pageOf, seedNeedy, sendEmote, sendGift, sendHelp, visit } from '../support/social';
import { rankingOf, seedJoined, seedPlayed, seedWallFact } from '../support/wall';
import {
  at,
  clanOf,
  dayAfter,
  FRI,
  finishedOn,
  MON,
  NEXT_MON,
  NEXT_TUE,
  playedBy,
  readOn,
  rolesAt,
  SAT,
  SUN,
  scoreIn,
  sharedOut,
  THU,
  TUE,
  told,
  WED,
  WEEK,
} from './ranking-setup';

beforeEach(resetDatabase);

const UNO = 'Olivo Uno';
const DOS = 'Olivo Dos';
const TRES = 'Olivo Tres';
const CUATRO = 'Olivo Cuatro';
const CINCO = 'Olivo Cinco';

describe('the three examples of a Thursday (E08-REQ-66)', () => {
  /** 5 days of 6, 20 of 30 and 3 of 3. */
  async function examples() {
    const world = await clanOf(2, 10, 1);
    const [two, ten, one] = world.families;
    const days = finishedOn(THU);
    await playedBy(two, [days, [MON, TUE]]);
    await playedBy(ten, sharedOut(20, 10, days));
    await playedBy(one, [days]);
    return { world, two, ten, one };
  }

  it('E08-REQ-54, E08-REQ-58, E08-REQ-60: 100, 85 and 65, whole', async () => {
    const { world, two, ten, one } = await examples();

    expect(await readOn(world, THU)).toStrictEqual({
      serverNow: at(THU),
      memberId: world.admin.id,
      week: { kind: 'current', firstDay: MON, lastDay: SUN, finishedDays: 3 },
      families: [
        { id: one?.id, name: TRES, own: false, score: 100, position: 1 },
        { id: two?.id, name: UNO, own: true, score: 85, position: 2 },
        { id: ten?.id, name: DOS, own: false, score: 65, position: 3 },
      ],
    });
  });

  it('E08-REQ-56, E08-REQ-57 (D-E08-62): what is done today, and in the week before, changes nothing', async () => {
    const { world } = await examples();
    const before = await readOn(world, THU);

    for (const member of world.members) await seedPlayed(member, [THU, '2027-01-03', '2026-12-28']);

    expect(await readOn(world, THU)).toEqual(before);
    for (const hours of [0, 23.9]) {
      const { families } = await readOn(world, THU, hours);
      expect(families, `${hours} hours into the day`).toEqual(before.families);
    }
    // The control: it counts once the day has ended.
    expect(scoreIn(await readOn(world, FRI), DOS)).toBe(75);
  });
});

describe('the score (R394, R420 and R421)', () => {
  const ALL = [...WEEK];
  const MANY = (days: readonly string[]) => Array.from({ length: 10 }, () => days);

  interface Row {
    readonly today: string;
    /** The days that each Member has played. There are as many Members as lists. */
    readonly played: readonly (readonly string[])[];
    /** The day on which that Member arrived, by their place. The others, long before. */
    readonly joined?: Readonly<Record<number, string>>;
    readonly score: number;
  }

  const ROWS: Readonly<Record<string, Row>> = {
    '5 of 6, 83.3 %': {
      today: THU,
      played: [
        [MON, TUE, WED],
        [MON, TUE],
      ],
      score: 85,
    },
    'the same, and the other one plays today': {
      today: THU,
      played: [
        [MON, TUE, WED],
        [MON, TUE, THU],
      ],
      score: 85,
    },
    '20 of 30, 66.7 %': { today: THU, played: sharedOut(20, 10, ALL), score: 65 },
    '3 of 3': { today: THU, played: [[MON, TUE, WED]], score: 100 },
    '1 of 2, on a Tuesday': { today: TUE, played: [[MON], []], score: 50 },
    '11 of 12, 91.7 %, rounded down': { today: SUN, played: sharedOut(11, 2, ALL), score: 90 },
    '1 of 8, 12.5 %: an exact half goes up': { today: FRI, played: [[MON], []], score: 15 },
    '3 of 8, 37.5 %: another half': { today: FRI, played: [[MON, TUE], [MON]], score: 40 },
    '5 of 8, 62.5 %: and another': { today: FRI, played: sharedOut(5, 2, ALL), score: 65 },
    '6 of 6, and another one arrives today': {
      today: THU,
      played: [[MON, TUE, WED], [MON, TUE, WED], []],
      joined: { 2: THU },
      score: 100,
    },
    'one who arrives today and plays adds nothing either': {
      today: THU,
      played: [[MON, TUE, WED], [MON], [THU]],
      joined: { 2: THU },
      score: 65,
    },
    '7 of 7: one arrived yesterday, and played': {
      today: THU,
      played: [[MON, TUE, WED], [MON, TUE, WED], [WED]],
      joined: { 2: WED },
      score: 100,
    },
    '6 of 7, 85.7 %: the same, who did not play': {
      today: THU,
      played: [[MON, TUE, WED], [MON, TUE, WED], []],
      joined: { 2: WED },
      score: 85,
    },
    '6 of 8: one arrived on Tuesday and has not played': {
      today: THU,
      played: [[MON, TUE, WED], [MON, TUE, WED], []],
      joined: { 2: TUE },
      score: 75,
    },
    '0 of 6': { today: THU, played: [[], []], score: 0 },
    '1 of 60, 1.7 %: the least bar': {
      today: SUN,
      played: [[MON], ...MANY([]).slice(1)],
      score: 5,
    },
    '2 of 60, 3.3 %': { today: SUN, played: [[MON], [SAT], ...MANY([]).slice(2)], score: 5 },
    '0 of 60: nobody has played, and there is no least bar': {
      today: SUN,
      played: MANY([]),
      score: 0,
    },
    '59 of 60, 98.3 %: full with a day missing': {
      today: SUN,
      played: sharedOut(59, 10, ALL),
      score: 100,
    },
    '13 of 14, 92.9 %, on a Monday': {
      today: NEXT_MON,
      played: [ALL, ALL.slice(0, 6)],
      score: 95,
    },
    '1 of 7, 14.3 %: only on Sunday, seen on Monday': {
      today: NEXT_MON,
      played: [[SUN]],
      score: 15,
    },
    '0 of 6: the same, on that Sunday': { today: SUN, played: [[SUN]], score: 0 },
    '1 of 1: the same, on Tuesday, having played on Monday': {
      today: NEXT_TUE,
      played: [[SUN, NEXT_MON]],
      score: 100,
    },
    '7 of 7, and another one arrives on that Monday': {
      today: NEXT_MON,
      played: [ALL, []],
      joined: { 1: NEXT_MON },
      score: 100,
    },
    '1 of 70, 1.4 %, on a Monday': {
      today: NEXT_MON,
      played: [[SUN], ...MANY([]).slice(1)],
      score: 5,
    },
    '69 of 70, 98.6 %, on a Monday': {
      today: NEXT_MON,
      played: sharedOut(69, 10, ALL),
      score: 100,
    },
  };

  it.each(Object.entries(ROWS))('E08-REQ-58: %s', async (_, { today, played, joined, score }) => {
    const world = await clanOf(played.length);
    await playedBy(world.families[0], played);
    for (const [place, day] of Object.entries(joined ?? {})) {
      const member = world.members[Number(place)];
      if (member) await seedJoined(member, day);
    }

    expect(told(await readOn(world, today))).toEqual([[UNO, score, 1]]);
  });

  it('E08-REQ-58 (R393): 3 of 3 once the one who did not play is retired', async () => {
    const { world, retire, phoneOf } = await rolesAt(THU);
    await retire(world.otherTutor.id);
    await seedPlayed(world.other, [MON, TUE, WED]);

    expect(told(await rankingOf(await phoneOf('other')))).toEqual([
      [DOS, 100, 1],
      [UNO, 0, 2],
    ]);
  });

  it('E08-REQ-58 (R421): the least bar passes nobody: at most, it ties', async () => {
    const world = await clanOf(10, 10, 10);
    const [uno, dos] = world.families;
    await playedBy(uno, [[MON]]);
    await playedBy(dos, [[MON, TUE]]);

    expect(told(await readOn(world, SUN))).toEqual([
      [DOS, 5, 1],
      [UNO, 5, 1],
      [TRES, 0, 2],
    ]);
  });
});

describe('who arrives (R420)', () => {
  // With three played days, or as many as they could, each number of possible days has its own score.
  const SCORES = [0, 100, 100, 100, 75, 60, 50, 45] as const;

  it.each([
    { created: '2027-01-01', onThursday: 3, onMonday: 7 },
    { created: '2027-01-04', onThursday: 3, onMonday: 7 },
    { created: '2027-01-05', onThursday: 2, onMonday: 6 },
    { created: '2027-01-06', onThursday: 1, onMonday: 5 },
    { created: '2027-01-07', onThursday: 0, onMonday: 4 },
    { created: '2027-01-10', onThursday: null, onMonday: 1 },
    { created: '2027-01-11', onThursday: null, onMonday: 0 },
  ])(
    'E08-REQ-58: created on $created: $onThursday possible days on Thursday and $onMonday on Monday',
    async ({ created, onThursday, onMonday }) => {
      // «Olivo Uno» is there so that there is always somebody to count.
      const world = await clanOf(1, 1);
      const [, newcomer] = world.members;
      if (!newcomer) throw new Error('there is no second Member');
      await seedJoined(newcomer, created);
      const since = [...WEEK].filter((day) => day >= created);

      if (onThursday !== null) {
        // One day only: 1 of 3, of 2 and of 1 are told apart.
        const [first] = since;
        await seedPlayed(newcomer, first ? [first] : []);
        const expected = { 0: 0, 1: 100, 2: 50, 3: 35 }[onThursday];
        expect(scoreIn(await readOn(world, THU), DOS)).toBe(expected);
      }

      await seedPlayed(newcomer, since.slice(0, 3));
      expect(scoreIn(await readOn(world, NEXT_MON), DOS)).toBe(SCORES[onMonday]);
    },
  );

  it.each([
    ['at its first second', '2027-01-05T23:00:00Z', 50],
    ['in its first hour, which is of the day before in UTC', '2027-01-05T23:59:59.999Z', 50],
    ['at noon', '2027-01-06T12:00:00Z', 50],
    ['in its last second', '2027-01-06T22:59:59.999Z', 50],
    ['a millisecond before it', '2027-01-05T22:59:59.999Z', 35],
    ['a millisecond after it', '2027-01-06T23:00:00Z', 100],
  ])(
    'E08-REQ-58 (D-E08-67): the day counts whole, in the zone of the Clan: %s',
    async (_, created, score) => {
      const world = await clanOf(1, 1);
      const [, newcomer] = world.members;
      if (!newcomer) throw new Error('there is no second Member');
      await update('members', newcomer.id, { created_at: Date.parse(created) });
      await seedPlayed(newcomer, [THU]);

      // On Friday: of Wednesday and Thursday, one; of Tuesday to Thursday, one; or only Thursday.
      expect(scoreIn(await readOn(world, FRI), DOS)).toBe(score);
    },
  );

  it('E08-REQ-58: whether they have chosen their PIN or come in does not matter', async () => {
    const world = await clanOf(1, 1);
    const family = world.families[1]?.id as string;
    await playedBy(world.families[1], [[MON, TUE, WED]]);
    await seedMember(family, { name: 'Temporal', temporaryPin: true, createdAt: at(TUE) });

    // 3 of 5.
    expect(scoreIn(await readOn(world, THU), DOS)).toBe(60);
  });
});

describe('days played before arriving, which only a repair or another time zone can leave (R431)', () => {
  it('E08-REQ-58: nobody has more played days than possible ones, and the answer is still a whole one', async () => {
    const world = await clanOf(1, 1, 2);
    const [, newcomer, recent] = world.members;
    if (!newcomer || !recent) throw new Error('there is somebody missing');
    await seedPlayed(newcomer, [MON]);
    await seedJoined(newcomer, THU);
    await seedPlayed(recent, [MON, TUE, WED]);
    await seedJoined(recent, WED);

    // None of 0 in «Olivo Dos», and 1 of 1 and none of 3 in «Olivo Tres».
    expect(told(await readOn(world, THU))).toEqual([
      [TRES, 25, 1],
      [DOS, 0, 2],
      [UNO, 0, 2],
    ]);
  });
});

describe('a played day (R390)', () => {
  const COUNTS: readonly ActivityType[] = [
    'care.performed',
    'interaction.help',
    'interaction.gift',
    'interaction.emote',
    'interaction.date',
  ];
  const TYPES = Object.keys(activityPayloadSchemas) as ActivityType[];

  it.each(TYPES.map((type) => ({ type, counts: COUNTS.includes(type) })))(
    'E08-REQ-57 (OKR-1): $type of oneself: $counts',
    async ({ type, counts }) => {
      const world = await clanOf(1);
      await seedPlayed(world.admin, [MON], type);

      expect(told(await readOn(world, TUE))).toEqual([[UNO, counts ? 100 : 0, 1]]);
    },
  );

  it('E08-REQ-57: many on one day, of every type, are one played day', async () => {
    const world = await clanOf(1);
    for (const type of COUNTS) await seedPlayed(world.admin, [MON, MON, MON], type);

    expect(scoreIn(await readOn(world, THU), UNO)).toBe(35);
  });

  it('E08-REQ-57: two Members on one day are two', async () => {
    const world = await clanOf(2);
    await playedBy(world.families[0], [[MON], [MON]]);

    expect(scoreIn(await readOn(world, WED), UNO)).toBe(50);
  });

  it.each(COUNTS.slice(1))(
    'E08-REQ-57: %s is of who did it, and not of the owner',
    async (type) => {
      const world = await clanOf(1, 1);
      const [actor, owner] = world.members;
      if (!actor || !owner) throw new Error('there are not two Members');
      await seedWallFact(type, { actor, owner, at: at(MON) });

      expect(told(await readOn(world, TUE))).toEqual([
        [UNO, 100, 1],
        [DOS, 0, 2],
      ]);
    },
  );

  it('E08-REQ-59 (R393): it is of the Family of its author now, whichever it was when it was saved', async () => {
    const world = await clanOf(1, 1);
    const [author, neighbour] = world.members;
    if (!author || !neighbour) throw new Error('there are not two Members');
    await seedWallFact('care.performed', {
      actor: { id: author.id, family_id: neighbour.family_id },
      at: at(MON),
    });

    expect(told(await readOn(world, TUE))).toEqual([
      [UNO, 100, 1],
      [DOS, 0, 2],
    ]);
  });

  /**
   * Each one is of the kid, one of three in «Olivo Uno», on a Wednesday of 2026 that is read on the
   * Thursday: 1 of 9 is 10. What it does to somebody else is to one of «Olivo Dos», which has to stay at 0.
   */
  const WEDNESDAY = '2026-01-21';
  type Context = Awaited<ReturnType<typeof rolesAt>> & { readonly phone: Browser };
  const now = at(WEDNESDAY);
  const fresh = { last_updated_at: now, created_at: at('2026-01-20') } as const;
  const own = (context: Context) => context.world.kid.id;
  const neighbour = (context: Context) => context.world.other.id;

  const DEEDS: readonly {
    readonly name: string;
    readonly counts: boolean;
    readonly act: (context: Context) => Promise<Response>;
    readonly status?: number;
  }[] = [
    {
      name: 'warming an egg',
      counts: true,
      act: async (context) =>
        takeCare(context.phone, (await seedCarogotchi(own(context), fresh)).id, 'warm'),
    },
    {
      name: 'feeding',
      counts: true,
      act: async (context) =>
        takeCare(context.phone, (await seedBaby(own(context), { ...fresh, ...ROOMY })).id, 'feed'),
    },
    {
      name: 'putting to sleep',
      counts: true,
      act: async (context) =>
        takeCare(
          context.phone,
          (await seedBaby(own(context), { ...fresh, ...ROOMY, energy: 1000 })).id,
          'sleep',
        ),
    },
    {
      name: 'a care with an item',
      counts: true,
      act: async (context) => {
        const pet = await seedBaby(own(context), { ...fresh, ...ROOMY, food: 0 });
        await seedStack(own(context), 'baya', 1);
        return takeCareWith(context.phone, pet.id, 'feed', 'baya');
      },
    },
    {
      name: '«Arriba»',
      counts: false,
      act: async (context) =>
        takeCare(
          context.phone,
          (await seedBaby(own(context), { ...fresh, ...ROOMY, asleep: 1 })).id,
          'wake',
        ),
    },
    {
      name: 'a help',
      counts: true,
      act: async (context) =>
        sendHelp(
          context.phone,
          (await seedNeedy(neighbour(context), { ...fresh, sad_since: now })).id,
        ),
    },
    {
      name: 'a gift',
      counts: true,
      act: async (context) => {
        const pet = await seedBaby(neighbour(context), { ...fresh, ...ROOMY });
        await seedStack(own(context), 'baya', 1);
        return sendGift(context.phone, pet.id, 'baya');
      },
    },
    {
      name: 'an Emote, from somebody with nobody at home',
      counts: true,
      act: async (context) =>
        sendEmote(context.phone, (await seedBaby(neighbour(context), fresh)).id),
    },
    {
      name: 'an Emote to one of the same Family',
      counts: true,
      act: async (context) =>
        sendEmote(context.phone, (await seedBaby(context.world.tutor.id, fresh)).id),
    },
    {
      name: 'a date',
      counts: true,
      act: async (context) => {
        const mine = await seedBaby(own(context), { ...fresh, ...ROOMY });
        const theirs = await seedBaby(neighbour(context), { ...fresh, ...ROOMY });
        return sendDate(context.phone, theirs.id, mine.id);
      },
    },
    {
      name: 'a visit',
      counts: false,
      act: async (context) => visit(context.phone, (await seedBaby(neighbour(context), fresh)).id),
    },
    { name: 'adopting', counts: false, act: ({ phone }) => adopt(phone), status: 201 },
    {
      name: 'hatching',
      counts: false,
      act: async (context) =>
        hatch(context.phone, (await seedReadyEgg(own(context), fresh)).id, 'Brote'),
    },
    {
      name: 'growing',
      counts: false,
      act: async (context) => evolve(context.phone, (await seedGrownBaby(own(context), fresh)).id),
    },
    {
      name: 'sending to rest',
      counts: false,
      act: async (context) => {
        await seedAdult(own(context), fresh);
        return sendToRest(context.phone, (await seedAdult(own(context), fresh)).id);
      },
    },
    {
      name: 'bringing one home',
      counts: false,
      act: async (context) => {
        await seedAdult(own(context), fresh);
        return bringHome(context.phone, (await seedResting(own(context), now - 1000)).id);
      },
    },
    {
      name: 'bringing an egg home',
      counts: false,
      status: 201,
      act: async (context) =>
        claimEgg(context.phone, (await seedPendingEgg(own(context))).id, newCommandId()),
    },
    {
      name: 'a new name',
      counts: false,
      act: async (context) => renamePet(context.phone, (await seedBaby(own(context), fresh)).id),
    },
  ];

  it.each(DEEDS)('E08-REQ-57: by its command: $name: $counts', async ({ act, counts, status }) => {
    const context = await rolesAt(WEDNESDAY);
    const sent = await act({ ...context, phone: await context.phoneOf('kid') });
    await success(sent, status);

    context.goTo(at(dayAfter(WEDNESDAY, 1)));

    expect(told(await rankingOf(await context.phoneOf('admin')))).toEqual(
      counts
        ? [
            [UNO, 10, 1],
            [DOS, 0, 2],
          ]
        : [
            [DOS, 0, 1],
            [UNO, 0, 1],
          ],
    );
  });

  it('E08-REQ-57: looking at the game, at one Carogotchi or at the ranking is not playing', async () => {
    const { world, phoneOf, goTo } = await rolesAt(WEDNESDAY);
    const pet = await seedBaby(world.other.id, fresh);
    const phone = await phoneOf('kid');
    await pageOf(phone, pet.id);
    await rankingOf(phone);
    expect(await facts()).toEqual([]);

    goTo(at(dayAfter(WEDNESDAY, 1)));
    const { families } = await rankingOf(await phoneOf('kid'));
    expect(families.map(({ score }) => score)).toEqual([0, 0]);
  });

  it('E08-REQ-57: how a Carogotchi is takes nothing away', async () => {
    const world = await clanOf(1, 1, 1, 1);
    const [withEgg, withSick, withResting] = world.members;
    if (!withEgg || !withSick || !withResting) throw new Error('there are not three Members');
    await seedCarogotchi(withEgg.id);
    await seedBaby(withSick.id, { wellbeing: 'sick', food: 0 });
    await seedResting(withResting.id);
    for (const family of world.families) await playedBy(family, [[MON]]);

    expect((await readOn(world, WED)).families.map(({ score }) => score)).toEqual([50, 50, 50, 50]);
  });
});

describe('whoever is retired (R393)', () => {
  it('E08-REQ-59: counts neither above nor below the line, and comes back as if they had not gone', async () => {
    const { world, phoneOf, retire, reactivate, goTo } = await rolesAt(THU);
    // 3 of 3 of one, and 1 of 3 of the other.
    await seedPlayed(world.other, [MON, TUE, WED]);
    await seedPlayed(world.otherTutor, [MON]);
    const score = async () => scoreIn(await rankingOf(await phoneOf('admin')), DOS);
    expect(await score()).toBe(65);

    await retire(world.other.id);
    expect(await score(), 'without the one who played every day').toBe(35);
    await reactivate(world.other.id);
    expect(await score()).toBe(65);

    await retire(world.otherTutor.id);
    expect(await score(), 'without the one who played once').toBe(100);
    goTo(at(SAT));
    await reactivate(world.otherTutor.id);
    // 4 of 10: the two days that they were away were possible ones.
    expect(await score()).toBe(40);
  });

  it('E08-REQ-59 (D-E08-71): also on a Monday, in the week before', async () => {
    const { world, phoneOf, retire, reactivate } = await rolesAt(NEXT_MON);
    await seedPlayed(world.other, WEEK);
    const score = async () => scoreIn(await rankingOf(await phoneOf('admin')), DOS);
    expect(await score()).toBe(50);

    await retire(world.otherTutor.id);
    expect(await score()).toBe(100);
    await reactivate(world.otherTutor.id);
    await retire(world.other.id);
    expect(await score()).toBe(0);
  });

  it('E08-REQ-59 (R395): their Family is not there without anybody else, and is back with them', async () => {
    const { world, phoneOf, retire, reactivate } = await rolesAt(THU);
    await seedPlayed(world.other, [MON, TUE, WED]);
    const names = async () => told(await rankingOf(await phoneOf('admin'))).map(([name]) => name);

    await retire(world.other.id);
    await retire(world.otherTutor.id);
    expect(await names()).toEqual([UNO]);
    await reactivate(world.other.id);
    expect(await names()).toEqual([DOS, UNO]);
  });
});

describe('which Families (R395)', () => {
  it.each([THU, NEXT_MON])(
    'E08-REQ-59: on %s: also if nobody has played or everybody arrived today, and not one without anybody',
    async (today) => {
      const world = await clanOf(1, 1, 0, 2);
      await playedBy(world.families[0], [[MON, TUE, WED]]);
      for (const member of world.families[3]?.members ?? []) {
        await seedJoined(member, today);
        await seedPlayed(member, [today]);
      }

      expect(told(await readOn(world, today))).toEqual([
        [UNO, today === THU ? 100 : 45, 1],
        [CUATRO, 0, 2],
        [DOS, 0, 2],
      ]);
    },
  );

  it.each([THU, NEXT_MON])(
    'E08-REQ-59 (D-E08-71): on %s: whoever has just arrived finds their own',
    async (today) => {
      const { world, phoneOf } = await rolesAt(today);
      await seedJoined(world.other, today);
      await seedJoined(world.otherTutor, today);

      const { families } = await rankingOf(await phoneOf('other'));
      expect(families.find(({ own }) => own)).toStrictEqual({
        id: world.familyB.id,
        name: DOS,
        own: true,
        score: 0,
        position: 1,
      });
      expect(families).toHaveLength(2);
    },
  );
});

describe('the order (R396)', () => {
  it('E08-REQ-60: 100, 100, 85, 65 and 0 are 1, 1, 2, 3 and 4', async () => {
    const world = await clanOf(1, 1, 2, 1, 2);
    const [uno, dos, tres, cuatro] = world.families;
    await playedBy(uno, [[MON, TUE, WED]]);
    await playedBy(dos, [[MON, TUE, WED]]);
    await playedBy(tres, sharedOut(5, 2, WEEK));
    await playedBy(cuatro, [[MON, WED]]);

    expect(told(await readOn(world, THU))).toEqual([
      [DOS, 100, 1],
      [UNO, 100, 1],
      [TRES, 85, 2],
      [CUATRO, 65, 3],
      [CINCO, 0, 4],
    ]);
  });

  it.each([
    ['50, 50, 50', [[MON], [MON], [MON]], [50, 50, 50]],
    ['nobody has played', [[], [], []], [0, 0, 0]],
  ] as const)('E08-REQ-60: %s: 1, 1, 1, by name', async (_, played, scores) => {
    const world = await clanOf(1, 1, 1);
    for (const [place, days] of played.entries()) await playedBy(world.families[place], [days]);

    expect(told(await readOn(world, WED))).toEqual([
      [DOS, scores[0], 1],
      [TRES, scores[1], 1],
      [UNO, scores[2], 1],
    ]);
  });

  it('E08-REQ-60: by the `score` that goes out: 98.3 per cent and 100 are the same', async () => {
    const world = await clanOf(1, 10);
    await playedBy(world.families[0], [WEEK.slice(0, 6)]);
    await playedBy(world.families[1], sharedOut(59, 10, WEEK));

    expect(told(await readOn(world, SUN))).toEqual([
      [DOS, 100, 1],
      [UNO, 100, 1],
    ]);
  });

  it('E08-REQ-60: with the same one, by `name_key` and not by how it is written', async () => {
    const world = await clanOf(1, 1, 1);
    const rename = (place: number, name: string) =>
      update('families', world.families[place]?.id as string, {
        name,
        name_key: name.toLowerCase(),
      });
    await rename(0, 'olivo Alto');
    await rename(1, 'OLIVO VERDE');
    await rename(2, 'Olivo Bajo');

    expect(told(await readOn(world, WED))).toEqual([
      ['olivo Alto', 0, 1],
      ['Olivo Bajo', 0, 1],
      ['OLIVO VERDE', 0, 1],
    ]);
  });
});

describe('the name and whose it is (R397)', () => {
  it('E08-REQ-60: the name is that of now, and `own` that of who reads', async () => {
    const { world, phoneOf } = await rolesAt(THU);
    await seedPlayed(world.kid, [MON]);
    await update('families', world.familyA.id, { name: TRES, name_key: TRES.toLowerCase() });

    for (const [who, own] of [
      ['kid', world.familyA.id],
      ['other', world.familyB.id],
    ] as const) {
      const read = await rankingOf(await phoneOf(who));
      expect(told(read)).toEqual([
        [TRES, 10, 1],
        [DOS, 0, 2],
      ]);
      expect(read.families.filter((family) => family.own).map(({ id }) => id)).toEqual([own]);
    }
  });
});
