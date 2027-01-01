import type { ActivityType } from '@caromagotchi/contracts/activity';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectOnlyRead, watched } from '../../../test/support/carodex';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { clanOf, phoneAt } from '../../../test/support/metrics';
import {
  RANKING,
  rankingOf,
  rowsReadBy,
  seedHistory,
  seedJoined,
  seedPlayed,
  seedWallFact,
} from '../../../test/support/wall';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Store } from '../../store/store';
import type { RosterFamily } from '../clan/roster';
import type { MemberDays } from './queries';
import { rankFamilies, readRanking, scoreOf } from './ranking';
import { finishedDaysOf, weekShown } from './weeks';

// The ranking, its races and what it reads. The acceptance tests are in `test/wall`.

describe('the score', () => {
  it.each([
    [5, 6, 85],
    [20, 30, 65],
    [3, 3, 100],
    [1, 2, 50],
    [11, 12, 90],
    [1, 8, 15],
    [6, 6, 100],
    [7, 7, 100],
    [6, 7, 85],
    [6, 8, 75],
    [0, 6, 0],
    [0, 0, 0],
    [1, 60, 5],
    [2, 60, 5],
    [59, 60, 100],
    [13, 14, 95],
    [1, 7, 15],
    [1, 1, 100],
    [1, 70, 5],
    [69, 70, 100],
    // Both sides of a half.
    [3, 8, 40],
    [49, 400, 10],
    [50, 400, 15],
  ])('R394, R421: %i of %i is %i', (played, possible, score) => {
    expect(scoreOf(played, possible)).toBe(score);
  });

  it('R394, R421: always a multiple of 5 up to 100 that never goes down with one day more', () => {
    for (let possible = 1; possible <= 84; possible += 1) {
      const scores = Array.from({ length: possible + 1 }, (_, played) => scoreOf(played, possible));
      expect(scores.every((score) => score % 5 === 0)).toBe(true);
      expect(scores).toEqual(scores.toSorted((one, other) => one - other));
      expect([scores[0], scores.at(-1)]).toEqual([0, 100]);
      expect(scores[1]).toBeGreaterThanOrEqual(5);
    }
  });
});

const THURSDAY = weekShown('2027-01-07');
const MONDAY = weekShown('2027-01-11');
const BEFORE = '2026-01-15';

/** Of each Member, how many days they played and, if it was not long ago, when they arrived. */
type People = readonly (readonly [played: number, joinedOn?: string])[];

function clan(families: Readonly<Record<string, People>>) {
  const roster: RosterFamily[] = [];
  const days: MemberDays[] = [];
  for (const [id, people] of Object.entries(families)) {
    const members = people.map((_, index) => ({
      id: `${id}-${index}`,
      displayName: 'Inventado',
      avatarId: 'zorro' as RosterFamily['members'][number]['avatarId'],
    }));
    roster.push({ id, name: `Olivo ${id}`, nameKey: `olivo ${id}`, members });
    people.forEach(([playedDays, joinedOn = BEFORE], index) => {
      days.push({ memberId: `${id}-${index}`, joinedOn, playedDays });
    });
  }
  return { roster, days };
}

const ranked = (families: Readonly<Record<string, People>>, week = THURSDAY) => {
  const { roster, days } = clan(families);
  return rankFamilies(roster, days, week, 'a').map(({ id, score, position }) => [
    id,
    score,
    position,
  ]);
};
const many = (length: number, played: number): People => Array.from({ length }, () => [played]);

describe('the order of the Families', () => {
  it('R394, R396: the three examples of a Thursday, with nothing else of them', () => {
    const { roster, days } = clan({ a: [[3], [2]], b: many(10, 2), c: [[3]] });

    expect(rankFamilies(roster, days, THURSDAY, 'a')).toStrictEqual([
      { id: 'c', name: 'Olivo c', own: false, score: 100, position: 1 },
      { id: 'a', name: 'Olivo a', own: true, score: 85, position: 2 },
      { id: 'b', name: 'Olivo b', own: false, score: 65, position: 3 },
    ]);
  });

  it('R396: a tie shares the position, in the order of the roster, and the next is not skipped', () => {
    const families = { z: [[0]], dos: [[3]], a: [[3], [2]], b: many(10, 2), uno: [[3]] } as const;

    expect(ranked(families)).toEqual([
      ['dos', 100, 1],
      ['uno', 100, 1],
      ['a', 85, 2],
      ['b', 65, 3],
      ['z', 0, 4],
    ]);
  });

  it('R396: compares what goes out and not what it was before it was rounded', () => {
    const almost: People = [...many(9, 7), [6]];

    expect(ranked({ almost, whole: [[7]] }, MONDAY)).toEqual([
      ['almost', 100, 1],
      ['whole', 100, 1],
    ]);
    expect(ranked({ least: [[1], ...many(9, 0)], two: [[2], ...many(9, 0)] }, MONDAY)).toEqual([
      ['least', 5, 1],
      ['two', 5, 1],
    ]);
  });

  it('R396: if nobody has played, all of them are the first', () => {
    expect(ranked({ a: [[0]], b: [[0], [0]], c: [[0]] })).toEqual([
      ['a', 0, 1],
      ['b', 0, 1],
      ['c', 0, 1],
    ]);
  });

  it('R420: whoever arrives counts from that day, and today adds nothing', () => {
    const two = many(2, 3);

    expect(
      ranked({
        today: [...two, [0, '2027-01-07']],
        played: [...two, [1, '2027-01-06']],
        idle: [...two, [0, '2027-01-06']],
        tuesday: [...two, [0, '2027-01-05']],
      }),
    ).toEqual([
      ['today', 100, 1],
      ['played', 100, 1],
      ['idle', 85, 2],
      ['tuesday', 75, 3],
    ]);
  });

  it('R431: of each Member, no more played days than possible ones, which do not make up for another', () => {
    expect(
      ranked({
        none: [[1, '2027-01-07']],
        one: [[2, '2027-01-06']],
        other: [[3, '2027-01-06'], [0]],
        whole: [[3]],
      }),
    ).toEqual([
      ['one', 100, 1],
      ['whole', 100, 1],
      ['other', 25, 2],
      ['none', 0, 3],
    ]);
  });

  it('R395, D-E08-71: on a Monday, a Family created that day is there with its bar empty', () => {
    expect(ranked({ recent: [[0, '2027-01-11']], a: [[7], [6]] }, MONDAY)).toEqual([
      ['a', 95, 1],
      ['recent', 0, 2],
    ]);
  });

  it('R395: a Family without anybody active is not there', () => {
    expect(ranked({ nobody: [], a: [[0]] })).toEqual([['a', 0, 1]]);
  });

  it.each([
    ['Thursday', THURSDAY, '2027-01-07'],
    ['Monday', MONDAY, '2027-01-11'],
  ])(
    'R422: none on a %s if everybody arrived today, and all with one of before',
    (_, week, today) => {
      const families = { a: [[0, today]], b: [[0, today]] } as const;

      expect(ranked(families, week)).toEqual([]);
      expect(ranked({ ...families, c: [[0]] }, week)).toHaveLength(3);
      expect(ranked({}, week)).toEqual([]);
    },
  );

  it('R398: whoever is in one of the two lists only does not count', () => {
    const { roster, days } = clan({ a: [[3], [0]], gone: [[3]], b: [[3]] });
    const ofA = days.filter(({ memberId }) => memberId === 'a-0');
    const stranger = { memberId: 'somebody', joinedOn: BEFORE, playedDays: 0 };

    expect(rankFamilies(roster, [...ofA, stranger], THURSDAY, 'a')).toStrictEqual([
      { id: 'a', name: 'Olivo a', own: true, score: 100, position: 1 },
    ]);
  });
});

const at = (day: string, time = '12:00:00') => Date.parse(`${day}T${time}Z`);
const ON_THURSDAY = at('2027-01-07');
const ON_SUNDAY = at('2027-01-10');
const ON_MONDAY = at('2027-01-11');
const WEEK = finishedDaysOf(MONDAY);

/** `[own, other…]`: the score of each Family of the Clan, in the order of `clanOf`. */
async function scoresAt(instant: number, world: Awaited<ReturnType<typeof clanOf>>) {
  const { families } = await rankingOf(await world.adminAt(instant));
  return world.families.map(({ id }) => families.find((family) => family.id === id)?.score);
}

/** As the commands leave the row: only whoever is active has a PIN. */
const setStatus = (memberId: string, status: 'active' | 'retired') =>
  testEnv.DB.prepare(
    `UPDATE members SET status = ?1, pin_salt = CASE WHEN ?1 = 'active' THEN 'invented' END,
       pin_hmac = CASE WHEN ?1 = 'active' THEN 'invented' END
     WHERE id = ?2`,
  )
    .bind(status, memberId)
    .run();

describe('GET /api/ranking', () => {
  beforeEach(resetDatabase);
  afterEach(() => vi.restoreAllMocks());

  it('R389: what it answers, in which only `own` and `memberId` are of who reads', async () => {
    const world = await clanOf(1, 2);
    const [alba, , other] = world.members as [Member, Member, Member];
    await seedPlayed(alba, WEEK.slice(0, 2));
    const mine = await rankingOf(await world.adminAt(ON_THURSDAY));
    const theirs = await readRanking(
      { store: createD1Store(testEnv.DB), now: ON_THURSDAY },
      { memberId: other.id, familyId: other.family_id },
    );

    expect(mine).toMatchObject({
      serverNow: ON_THURSDAY,
      memberId: alba.id,
      week: { kind: 'current', firstDay: '2027-01-04', lastDay: '2027-01-10', finishedDays: 3 },
      families: [
        { id: alba.family_id, own: true, score: 65, position: 1 },
        { id: other.family_id, own: false, score: 0, position: 2 },
      ],
    });
    expect(theirs).toStrictEqual({
      ...mine,
      memberId: other.id,
      families: mine.families.map((family) => ({ ...family, own: !family.own })),
    });
  });

  it.each<[ActivityType, number]>([
    ['care.performed', 35],
    ['interaction.help', 35],
    ['interaction.gift', 35],
    ['interaction.emote', 35],
    ['interaction.date', 35],
    ['visit.made', 0],
    ['carogotchi.adopted', 0],
    ['carogotchi.hatched', 0],
    ['carogotchi.evolved', 0],
    ['egg.granted', 0],
    ['item.granted', 0],
    ['item.used', 0],
    ['friendship.level_up', 0],
    ['carogotchi.recovered', 0],
  ])(
    'R390: a day with `%s` gives %i, however many times, and only to who did it',
    async (type, score) => {
      const world = await clanOf(1, 1);
      const [alba, other] = world.members as [Member, Member];
      for (const hour of ['10', '11']) {
        await seedWallFact(type, {
          actor: alba,
          owner: other,
          at: at('2027-01-05', `${hour}:00:00`),
        });
      }

      expect(await scoresAt(ON_THURSDAY, world)).toEqual([score, 0]);
    },
  );

  it('R391, R392: the day is that of Madrid, and only the finished days of the week count', async () => {
    const world = await clanOf(1, 1, 1, 1);
    const [early, late, today, night] = world.members as [Member, Member, Member, Member];
    await seedWallFact('care.performed', { actor: early, at: at('2027-01-03', '22:59:59') });
    await seedWallFact('care.performed', { actor: late, at: at('2027-01-03', '23:00:00') });
    await seedWallFact('care.performed', { actor: today, at: at('2027-01-06', '23:00:00') });
    await seedWallFact('care.performed', { actor: night, at: at('2027-01-06', '22:59:59') });

    expect(await scoresAt(ON_THURSDAY, world)).toEqual([0, 35, 0, 35]);
  });

  it('R392: what is played on a Sunday is seen on the Monday after it and never again', async () => {
    const world = await clanOf(1);
    await seedPlayed(world.admin, ['2027-01-10']);

    expect(await scoresAt(at('2027-01-10', '22:59:59'), world)).toEqual([0]);
    expect(await scoresAt(at('2027-01-10', '23:00:00'), world)).toEqual([15]);
    expect(await scoresAt(at('2027-01-11', '23:00:00'), world)).toEqual([0]);
  });

  it.each([
    ['from two years', '2027-01-04', '2026-12-28'],
    ['that lasts 167 hours', '2027-03-29', '2027-03-22'],
    ['that lasts 169 hours', '2027-11-01', '2027-10-25'],
  ])('R392: a week %s has its seven days', async (_name, monday, firstDay) => {
    const world = await clanOf(1, 1);
    const week = weekShown(monday);
    await seedPlayed(world.admin, finishedDaysOf(week));
    const read = await rankingOf(await world.adminAt(at(monday)));

    expect(read.week).toStrictEqual({ ...week, firstDay });
    expect(read.families.map(({ score }) => score)).toEqual([100, 0]);
  });

  it('R420: the day of arrival is that of Madrid, and counts whole', async () => {
    const world = await clanOf(1, 1);
    const [alba, other] = world.members as [Member, Member];
    await createdAt(alba.id, at('2027-01-05', '22:59:59'));
    await createdAt(other.id, at('2027-01-05', '23:00:00'));
    await seedPlayed(alba, ['2027-01-06']);
    await seedPlayed(other, ['2027-01-06']);

    expect(await scoresAt(ON_THURSDAY, world)).toEqual([50, 100]);
  });

  it('R393: a retired Member counts neither above nor below, and comes back with their days', async () => {
    const world = await clanOf(1, 2, 1);
    const [, idle, constant, alone] = world.members as [Member, Member, Member, Member];
    await seedPlayed(constant, WEEK.slice(0, 3));
    await seedPlayed(alone, WEEK.slice(0, 3));
    expect(await scoresAt(ON_THURSDAY, world)).toEqual([0, 50, 100]);

    await setStatus(idle.id, 'retired');
    await setStatus(alone.id, 'retired');
    expect(await scoresAt(ON_THURSDAY, world)).toEqual([0, 100, undefined]);

    await setStatus(idle.id, 'active');
    await setStatus(alone.id, 'active');
    expect(await scoresAt(ON_THURSDAY, world)).toEqual([0, 50, 100]);
  });

  it('R422: no Family on the first day of a Clan', async () => {
    const world = await clanOf(1, 1);
    for (const member of world.members) await seedJoined(member, '2027-01-11');
    const read = await rankingOf(await world.adminAt(ON_MONDAY));

    expect(read).toMatchObject({ week: { kind: 'previous', finishedDays: 7 }, families: [] });
  });

  it('R388: it writes nothing, and a query changes nothing', async () => {
    const world = await clanOf(1, 1);
    await expectOnlyRead(await world.adminAt(ON_THURSDAY), RANKING);
    const phone = await world.adminAt(ON_THURSDAY);
    const asked = await phone.get(`${RANKING}?week=1&scope=family`);

    expect(await asked.json()).toStrictEqual(await rankingOf(phone));
  });

  it('R402: the log has nothing of the answer', async () => {
    const world = await clanOf(1, 1);
    const phone = await world.adminAt(ON_THURSDAY);
    const logged = captureConsole();
    const { families, memberId } = await rankingOf(phone);
    const text = JSON.stringify(logged);

    for (const secret of [memberId, ...families.flatMap(({ id, name }) => [id, name])]) {
      expect(text).not.toContain(secret);
    }
  });
});

type Member = Awaited<ReturnType<typeof clanOf>>['members'][number];

const createdAt = (memberId: string, instant: number) =>
  testEnv.DB.prepare('UPDATE members SET created_at = ?1 WHERE id = ?2')
    .bind(instant, memberId)
    .run();

/** Runs one of the two reads, then `between`, and then the other. */
function interrupted(first: 'roster' | 'days', between: () => Promise<unknown>): Store {
  const real = createD1Store(testEnv.DB);
  const isFirst = (sql: string) => /\bFROM families\b/.test(sql) === (first === 'roster');
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const query: Store['query'] = async <Row>(...args: Parameters<Store['query']>) => {
    if (!isFirst(args[0])) {
      await released;
      return real.query<Row>(...args);
    }
    const rows = await real.query<Row>(...args);
    await between();
    release();
    return rows;
  };
  return { ping: () => real.ping(), commitBatch: (batch) => real.commitBatch(batch), query };
}

describe.each(['roster', 'days'] as const)('R398: between both reads, the %s first', (first) => {
  beforeEach(resetDatabase);

  const readWhile = async (
    { admin }: Awaited<ReturnType<typeof clanOf>>,
    between: () => Promise<unknown>,
    now = ON_THURSDAY,
  ) => {
    const actor = { memberId: admin.id, familyId: admin.family_id };
    const { families } = await readRanking({ store: interrupted(first, between), now }, actor);
    return new Map(families.map(({ id, score }) => [id, score]));
  };

  it('whoever is retired adds nothing, and their Family is left out if it was only them', async () => {
    const world = await clanOf(2, 1);
    const [alba, idle, alone] = world.members as [Member, Member, Member];
    await seedPlayed(alba, WEEK.slice(0, 3));
    const found = await readWhile(world, async () => {
      await setStatus(idle.id, 'retired');
      await setStatus(alone.id, 'retired');
    });

    expect(found).toEqual(new Map([[alba.family_id, 100]]));
  });

  it('whoever comes back or arrives adds nothing yet', async () => {
    const world = await clanOf(2, 1);
    const [alba, idle, alone] = world.members as [Member, Member, Member];
    await seedPlayed(alba, WEEK.slice(0, 3));
    for (const { id } of [idle, alone]) await setStatus(id, 'retired');
    const found = await readWhile(world, async () => {
      for (const { id } of [idle, alone]) await setStatus(id, 'active');
    });

    expect(found).toEqual(new Map([[alba.family_id, 100]]));
  });

  it('midnight passes: a deed and an arrival of the new day add nothing', async () => {
    const world = await clanOf(1, 1);
    const [alba, other] = world.members as [Member, Member];
    await seedPlayed(alba, WEEK.slice(0, 3));
    const midnight = at('2027-01-07', '23:00:00');
    const found = await readWhile(
      world,
      async () => {
        await seedWallFact('care.performed', { actor: other, at: midnight });
        await createdAt(other.id, midnight);
      },
      midnight - 1,
    );

    expect(found).toEqual(
      new Map([
        [alba.family_id, 100],
        [other.family_id, 0],
      ]),
    );
  });
});

describe('what it reads', () => {
  beforeEach(resetDatabase);

  const SIZES = [7, 7, 7, 7, 6, 6];

  /** The queries of the request that are not those of its session, with the rows that each one reads. */
  async function costAt(instant: number, world: Awaited<ReturnType<typeof clanOf>>) {
    const { phone, asked } = watched(await phoneAt(instant, world.admin, world.codeId));
    await rankingOf(phone);
    const own = asked.filter(({ sql }) => /\bFROM families\b|\bactivity\b/.test(sql));
    const rowsRead = await Promise.all(own.map(rowsReadBy));
    return { own, rowsRead };
  }

  it.each([
    ['Sunday', ON_SUNDAY, 520, 760],
    ['Monday', ON_MONDAY, 600, 880],
  ])('R399: on a %s, 40 Members, whatever the history', async (_name, instant, idle, busy) => {
    const world = await clanOf(...SIZES);
    expect(world.members).toHaveLength(40);
    expect((await costAt(instant, world)).rowsRead).toEqual([91, idle]);

    await seedHistory(world.members, WEEK, 40 * WEEK.length);
    expect((await costAt(instant, world)).rowsRead).toEqual([91, busy]);

    await seedHistory(world.members, finishedDaysOf(weekShown('2026-12-28')), 10_000);
    const { own, rowsRead } = await costAt(instant, world);
    expect(rowsRead).toEqual([91, busy]);
    expect(own.map(({ values }) => values.length)).toEqual([1, instant === ON_MONDAY ? 12 : 11]);
  });

  it('R399: finds each day by the three columns of its index, and asks the same with little', async () => {
    const world = await clanOf(1, 1, 1);
    const { own } = await costAt(ON_MONDAY, world);
    expect(own).toHaveLength(2);

    const { sql, values } = own[1] as (typeof own)[number];
    const plan = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...values)
      .all<{ detail: string }>();
    const step = plan.results.map(({ detail }) => detail).find((each) => /activity/.test(each));
    expect(step).toMatch(
      /^SEARCH activity USING COVERING INDEX activity_actor_day \(actor_member_id=\? AND clan_day=\? AND type=\?\)/,
    );
  });
});
