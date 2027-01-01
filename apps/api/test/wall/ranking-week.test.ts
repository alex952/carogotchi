/** Which week the ranking shows and which of its days count (CONTRACTS-8.3.md, R391, R392 and R422). */
import { clan } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { update } from '../support/inspect';
import { clanDay } from '../support/seams';
import { rankingOf, seedJoined, seedPlayed, seedWallFact } from '../support/wall';
import {
  at,
  clanOf,
  dayAfter,
  FRI,
  MON,
  NEXT_MON,
  NEXT_TUE,
  playedBy,
  readOn,
  rolesAt,
  SAT,
  SUN,
  scoreIn,
  THU,
  TUE,
  told,
  WED,
  WEEK,
  weekFrom,
} from './ranking-setup';

beforeEach(resetDatabase);

const UNO = 'Olivo Uno';
const DOS = 'Olivo Dos';

describe('the week shown (R392)', () => {
  it.each([
    // The table of R392.
    ['2027-01-01T12:00:00Z', 'current', '2026-12-28', '2027-01-03', 4],
    ['2027-01-04T12:00:00Z', 'previous', '2026-12-28', '2027-01-03', 7],
    ['2027-01-05T12:00:00Z', 'current', '2027-01-04', '2027-01-10', 1],
    ['2027-01-07T12:00:00Z', 'current', '2027-01-04', '2027-01-10', 3],
    ['2027-01-10T22:59:59Z', 'current', '2027-01-04', '2027-01-10', 6],
    ['2027-01-10T23:00:00Z', 'previous', '2027-01-04', '2027-01-10', 7],
    ['2027-01-11T22:59:59Z', 'previous', '2027-01-04', '2027-01-10', 7],
    ['2027-01-11T23:00:00Z', 'current', '2027-01-11', '2027-01-17', 1],
    ['2027-03-28T21:59:59Z', 'current', '2027-03-22', '2027-03-28', 6],
    ['2027-03-28T22:00:00Z', 'previous', '2027-03-22', '2027-03-28', 7],
    // From Saturday to Sunday, and the days of the week that are left.
    ['2027-01-06T12:00:00Z', 'current', '2027-01-04', '2027-01-10', 2],
    ['2027-01-08T12:00:00Z', 'current', '2027-01-04', '2027-01-10', 4],
    ['2027-01-09T22:59:59Z', 'current', '2027-01-04', '2027-01-10', 5],
    ['2027-01-09T23:00:00Z', 'current', '2027-01-04', '2027-01-10', 6],
    // The Tuesday after the clocks go forward, and the week in which they go back.
    ['2027-03-29T21:59:59Z', 'previous', '2027-03-22', '2027-03-28', 7],
    ['2027-03-29T22:00:00Z', 'current', '2027-03-29', '2027-04-04', 1],
    ['2027-10-31T22:59:59Z', 'current', '2027-10-25', '2027-10-31', 6],
    ['2027-10-31T23:00:00Z', 'previous', '2027-10-25', '2027-10-31', 7],
    ['2027-11-01T23:00:00Z', 'current', '2027-11-01', '2027-11-07', 1],
    // A Monday, the first day of the year in the Clan and still the year before in UTC.
    ['2028-12-31T22:59:59Z', 'current', '2028-12-25', '2028-12-31', 6],
    ['2028-12-31T23:00:00Z', 'previous', '2028-12-25', '2028-12-31', 7],
    // With a 29 of February.
    ['2028-03-01T12:00:00Z', 'current', '2028-02-28', '2028-03-05', 2],
  ] as const)(
    'E08-REQ-56: at %s: %s, from %s to %s, with %i finished days',
    async (instant, kind, firstDay, lastDay, finishedDays) => {
      const world = await clanOf(1);
      // All the days around it: those that have ended are all played, and no other one counts.
      const days = Array.from({ length: 16 }, (_, index) => dayAfter(firstDay, index - 4));
      await seedPlayed(world.admin, days);

      const read = await rankingOf(await world.adminAt(Date.parse(instant)));

      expect(read.serverNow).toBe(Date.parse(instant));
      expect(read.week).toStrictEqual({ kind, firstDay, lastDay, finishedDays });
      expect(told(read)).toEqual([[UNO, 100, 1]]);
    },
  );

  it.each([
    ['2027-01-01T12:00:00Z', ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']],
    ['2027-01-04T12:00:00Z', weekFrom('2026-12-28')],
    ['2027-01-05T12:00:00Z', ['2027-01-04']],
    ['2027-01-10T22:59:59Z', WEEK.slice(0, 6)],
    ['2027-01-10T23:00:00Z', WEEK],
    ['2027-03-28T22:00:00Z', weekFrom('2027-03-22')],
    ['2027-10-31T23:00:00Z', weekFrom('2027-10-25')],
  ])(
    'E08-REQ-56, E08-REQ-57: at %s each of its days counts, and no other',
    async (now, counted) => {
      const first = counted[0] as string;
      for (let index = -2; index < 10; index += 1) {
        await resetDatabase();
        const world = await clanOf(1);
        const day = dayAfter(first, index);
        await seedPlayed(world.admin, [day]);

        const [family] = (await rankingOf(await world.adminAt(Date.parse(now)))).families;

        expect((family?.score ?? 0) > 0, day).toBe((counted as readonly string[]).includes(day));
      }
    },
  );

  it('E08-REQ-56: also before the opening day of the content', async () => {
    const world = await clanOf(1);
    // Two weeks before, whichever it is: a person may change it.
    const before = dayAfter(clan.openingDay, -14);
    const yesterday = dayAfter(before, -1);
    await seedPlayed(world.admin, [yesterday]);

    const { week, families } = await readOn(world, before);

    expect(week.firstDay <= yesterday && yesterday <= week.lastDay).toBe(true);
    expect(families[0]?.score).toBeGreaterThan(0);
  });
});

describe('from one day to the next (R392, D-E08-62 and D-E08-69)', () => {
  it('E08-REQ-56: what is done on a Sunday is not there that day, is there on Monday and not on Tuesday', async () => {
    const world = await clanOf(1, 1);
    await playedBy(world.families[1], [[SUN]]);
    const from = async (instant: string) => {
      const { week, families } = await rankingOf(await world.adminAt(Date.parse(instant)));
      return [week.kind, families.find(({ name }) => name === DOS)?.score];
    };

    expect(await from('2027-01-10T22:59:59Z')).toEqual(['current', 0]);
    expect(await from('2027-01-10T23:00:00Z')).toEqual(['previous', 15]);
    expect(await from('2027-01-11T22:59:59Z')).toEqual(['previous', 15]);
    expect(await from('2027-01-11T23:00:00Z')).toEqual(['current', 0]);
  });

  it('E08-REQ-56: what is done on a Monday is there from Tuesday on, and not that day', async () => {
    const world = await clanOf(1);
    await seedPlayed(world.admin, [NEXT_MON]);

    expect(scoreIn(await readOn(world, NEXT_MON, 23), UNO)).toBe(0);
    expect(scoreIn(await readOn(world, NEXT_TUE, 0), UNO)).toBe(100);
    expect(scoreIn(await readOn(world, dayAfter(NEXT_MON, 2)), UNO)).toBe(50);
    expect(scoreIn(await readOn(world, dayAfter(NEXT_MON, 7)), UNO)).toBe(15);
    expect(scoreIn(await readOn(world, dayAfter(NEXT_MON, 8)), UNO)).toBe(0);
  });

  it('E08-REQ-56: from Saturday to Sunday, to the second', async () => {
    const world = await clanOf(1);
    await seedPlayed(world.admin, [SAT]);
    const scoreAt = async (instant: string) =>
      scoreIn(await rankingOf(await world.adminAt(Date.parse(instant))), UNO);

    expect(await scoreAt('2027-01-09T22:59:59Z')).toBe(0);
    // 1 of 6.
    expect(await scoreAt('2027-01-09T23:00:00Z')).toBe(15);
  });
});

describe('the day of a deed (R391)', () => {
  it.each([
    // Tuesday in Madrid, and Monday in UTC.
    { done: '2027-01-04T23:30:00Z', day: TUE },
    { done: '2027-01-04T22:59:59.999Z', day: MON },
    { done: '2027-01-04T23:00:00Z', day: TUE },
    // On summer time, two hours ahead.
    { done: '2027-07-06T22:30:00Z', day: '2027-07-07' },
    { done: '2027-07-06T21:59:59.999Z', day: '2027-07-06' },
    // The days on which the clocks change, which have 23 and 25 hours.
    { done: '2027-03-27T23:30:00Z', day: '2027-03-28' },
    { done: '2027-03-28T21:30:00Z', day: '2027-03-28' },
    { done: '2027-10-30T22:30:00Z', day: '2027-10-31' },
    { done: '2027-10-31T22:30:00Z', day: '2027-10-31' },
  ])('E08-REQ-57 (AD-9): what is done at $done is of $day in the Clan', async ({ done, day }) => {
    const world = await clanOf(1);
    await seedWallFact('care.performed', { actor: world.admin, at: Date.parse(done) });
    expect(clanDay(Date.parse(done)), 'control').toBe(day);

    // It is not there on its own day, whatever the hour is, and it is on the next one.
    expect(scoreIn(await readOn(world, day, 22), UNO)).toBe(0);
    expect(scoreIn(await readOn(world, dayAfter(day, 1), 0), UNO)).toBeGreaterThan(0);
  });

  it('E08-REQ-57: between two midnights it is one day, and over one it is two', async () => {
    const world = await clanOf(1, 1);
    const [over, within] = world.members;
    for (const [actor, instants] of [
      [over, ['2027-01-04T22:59:59Z', '2027-01-04T23:00:00Z']],
      [within, ['2027-01-04T23:00:00Z', '2027-01-05T22:59:59Z']],
    ] as const) {
      for (const instant of instants) {
        await seedWallFact('care.performed', { actor, at: Date.parse(instant) });
      }
    }

    expect(told(await readOn(world, WED))).toEqual([
      [UNO, 100, 1],
      [DOS, 50, 2],
    ]);
  });
});

describe('who arrives or goes on a Monday (D-E08-71)', () => {
  it('E08-REQ-58, E08-REQ-59: whoever arrives that day is not in the week before, and is from Tuesday on', async () => {
    const world = await clanOf(2, 1);
    const [old, fresh] = world.members;
    if (!old || !fresh) throw new Error('there are not two Members');
    await seedPlayed(old, [...WEEK, NEXT_MON]);
    await seedJoined(fresh, NEXT_MON);

    expect(scoreIn(await readOn(world, NEXT_MON), UNO)).toBe(100);
    expect(scoreIn(await readOn(world, NEXT_TUE), UNO)).toBe(50);
  });

  it('E08-REQ-58: whoever arrived on that Sunday has one possible day', async () => {
    const world = await clanOf(1, 1);
    const sunday = world.members[1];
    if (!sunday) throw new Error('there is no second Member');
    await seedJoined(sunday, SUN);
    await seedPlayed(sunday, [SUN]);

    expect(scoreIn(await readOn(world, SUN), DOS), 'on that Sunday').toBe(0);
    expect(scoreIn(await readOn(world, NEXT_MON), DOS)).toBe(100);
  });

  it('E08-REQ-59: whoever is retired that day is no longer in the week before', async () => {
    const { world, phoneOf, retire } = await rolesAt(NEXT_MON);
    await seedPlayed(world.other, WEEK);
    await seedPlayed(world.otherTutor, [MON]);
    // 8 of 14.
    expect(scoreIn(await rankingOf(await phoneOf('admin')), DOS)).toBe(55);

    await retire(world.other.id);

    expect(scoreIn(await rankingOf(await phoneOf('admin')), DOS)).toBe(15);
  });
});

describe('nobody to count (R422)', () => {
  it.each([
    [MON, { kind: 'previous', firstDay: '2026-12-28', lastDay: '2027-01-03', finishedDays: 7 }],
    [TUE, { kind: 'current', firstDay: MON, lastDay: SUN, finishedDays: 1 }],
    [THU, { kind: 'current', firstDay: MON, lastDay: SUN, finishedDays: 3 }],
    [SUN, { kind: 'current', firstDay: MON, lastDay: SUN, finishedDays: 6 }],
  ] as const)(
    'E08-REQ-56 (D-E08-70): on %s, the first day of a Clan: no Families, whoever has played; the next day, all',
    async (today, week) => {
      const world = await clanOf(1, 2);
      for (const member of world.members) {
        await seedJoined(member, today);
        await seedPlayed(member, [today]);
      }

      for (const hours of [12, 23.9]) {
        const read = await readOn(world, today, hours);
        expect(read).toStrictEqual({
          serverNow: at(today, hours),
          memberId: world.admin.id,
          week,
          families: [],
        });
      }
      expect(told(await readOn(world, dayAfter(today, 1), 0))).toEqual([
        [DOS, 100, 1],
        [UNO, 100, 1],
      ]);
    },
  );

  it.each([THU, NEXT_MON])(
    'E08-REQ-56, E08-REQ-59: on %s: one Member of yesterday is enough for every Family to be there',
    async (today) => {
      const world = await clanOf(1, 2, 1);
      for (const member of world.members) await seedJoined(member, today);
      const last = world.members.at(-1);
      if (!last) throw new Error('there is nobody');
      await seedJoined(last, dayAfter(today, -1));

      // Nobody has played, which is another thing.
      expect(told(await readOn(world, today))).toEqual([
        [DOS, 0, 1],
        ['Olivo Tres', 0, 1],
        [UNO, 0, 1],
      ]);
    },
  );

  it('E08-REQ-56, E08-REQ-59: a retired Member is not one of them, although they could have played', async () => {
    const { world, everybody, phoneOf, retire } = await rolesAt(FRI);
    for (const member of everybody) {
      if (member.id !== world.other.id) await seedJoined(member, FRI);
    }
    await seedPlayed(world.other, [MON, TUE]);
    expect((await rankingOf(await phoneOf('admin'))).families, 'control').toHaveLength(2);

    await retire(world.other.id);

    expect((await rankingOf(await phoneOf('admin'))).families).toEqual([]);
  });

  it('E08-REQ-56: in the last millisecond of the day before, they have one', async () => {
    const world = await clanOf(1);
    await update('members', world.admin.id, { created_at: at(THU, 0) - 1 });
    expect((await readOn(world, THU)).families).toHaveLength(1);

    await update('members', world.admin.id, { created_at: at(THU, 0) });
    expect((await readOn(world, THU)).families).toEqual([]);
  });
});
