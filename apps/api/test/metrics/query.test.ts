/** The table of the query (CONTRACTS-2.6.md, «The route»), before and after a week closes. */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { answered, clanOf, dayOf, endOf, readMetrics } from '../support/metrics';

beforeEach(resetDatabase);

const NONE = { week: null, latestClosedWeek: null };

/** The whole answer of a week of a Clan of one Member who did nothing. */
const quietWeek = (week: number, latestClosedWeek: number) => ({
  week,
  latestClosedWeek,
  firstDay: dayOf(week, 0),
  lastDay: dayOf(week, 6),
  okr1: { activeFamilies: 0, families: 1 },
  okr2: { constantMembers: 0, members: 1 },
  counters: {
    okr1SingleMemberFamilies: { count: 0, activeFamilies: 0, alarm: false },
    okr2LongSick: { count: 0, carogotchis: 0, alarm: false },
    okr3TopMember: { topCount: 0, total: 0, alarm: false },
    okr4TopFamilyPair: { topCount: 0, total: 0, alarm: false },
  },
  okr3: { crossFamilyInteractions: 0, members: 1 },
  okr4: { friendshipEggsHatched: 0 },
});

async function read(instant: number, query: string) {
  const world = await clanOf(1);
  return readMetrics(await world.adminAt(instant), query);
}

/** One millisecond before and at each of the first two closings. */
const INSTANTS = {
  'before week 1 closes': endOf(1) - 1,
  'as week 1 closes': endOf(1),
  'before week 2 closes': endOf(2) - 1,
  'as week 2 closes': endOf(2),
} as const;
type When = keyof typeof INSTANTS;

describe('without a week', () => {
  it.each(['before week 1 closes'] as When[])(
    'E02-REQ-142: %s there is none, and nothing else is said',
    async (when) => {
      expect(await answered(await read(INSTANTS[when], ''))).toStrictEqual(NONE);
    },
  );

  it.each([
    ['as week 1 closes', 1],
    ['before week 2 closes', 1],
    ['as week 2 closes', 2],
  ] as [When, number][])('E02-REQ-141: %s it is week %i', async (when, week) => {
    expect(await answered(await read(INSTANTS[when], ''))).toStrictEqual(quietWeek(week, week));
  });
});

describe('with a week', () => {
  it.each([
    ['as week 1 closes', 1, 1],
    ['before week 2 closes', 1, 1],
    ['as week 2 closes', 1, 2],
    ['as week 2 closes', 2, 2],
  ] as [When, number, number][])(
    'E02-REQ-124, E02-REQ-131: %s week %i is read, with the latest one, %i',
    async (when, week, latest) => {
      const body = await answered(await read(INSTANTS[when], `?week=${week}`));

      expect(body).toStrictEqual(quietWeek(week, latest));
    },
  );

  it.each([
    ['before week 1 closes', '1'],
    ['before week 1 closes', '2'],
    ['as week 1 closes', '2'],
    ['before week 2 closes', '2'],
    ['as week 2 closes', '3'],
    ['as week 2 closes', '99999999999999999999'],
  ] as [When, string][])('E02-REQ-124: %s, week %s is not closed', async (when, week) => {
    await expectInvalid(await read(INSTANTS[when], `?week=${week}`), ['week']);
  });
});

const MALFORMED = [
  '?week=0',
  '?week=-1',
  '?week=+1',
  '?week=%2B1',
  '?week=01',
  '?week=1.0',
  '?week=1e1',
  '?week=abc',
  '?week=',
  '?week=%201',
  '?week=1&week=1',
  '?week=1&week=2',
];

describe.each(['before week 1 closes', 'as week 2 closes'] as When[])('%s', (when) => {
  it.each(MALFORMED)('E02-REQ-124: «%s» is malformed', async (query) => {
    await expectInvalid(await read(INSTANTS[when], query), ['week']);
  });

  it.each([
    ['?weeks=1', 'weeks'],
    ['?Week=1', 'Week'],
    ['?week=1&clan=1', 'clan'],
  ])('E02-REQ-124: «%s» names the parameter that nobody knows', async (query, field) => {
    await expectInvalid(await read(INSTANTS[when], query), [field]);
  });
});
