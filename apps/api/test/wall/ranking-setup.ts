/** What the tests of the ranking share (CONTRACTS-8.3.md). Its seeds and reads are in `../support/wall`. */
import type { RankingResponse } from '@caromagotchi/contracts/wall';
import { setUp } from '../collection/setup';
import type { Browser } from '../support/browser';
import { clanOf, type MetricsClan, phoneAt } from '../support/metrics';
import { startOfClanDay } from '../support/seams';
import { rankingOf, seedJoined, seedPlayed } from '../support/wall';
import { DAY } from '../support/world';

const HOUR = DAY / 24;

/** A Clan day so many days after another one: dates of a calendar, which know of no clock. */
export const dayAfter = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The seven days of the week that starts on that Monday. */
export const weekFrom = (monday: string) =>
  Array.from({ length: 7 }, (_, index) => dayAfter(monday, index)) as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];

/** The week of the examples, which starts on `2027-01-04`, and the Monday and the Tuesday after it. */
export const WEEK = weekFrom('2027-01-04');
export const [MON, TUE, WED, THU, FRI, SAT, SUN] = WEEK;
export const [NEXT_MON, NEXT_TUE] = weekFrom('2027-01-11');

/** An instant of that Clan day, at noon unless it says so many hours after its start. */
export const at = (day: string, hours = 12) => startOfClanDay(day) + hours * HOUR;

/** The days of the week of the examples that have ended on that day of it, or on the Monday after it. */
export const finishedOn = (today: string) => WEEK.filter((day) => day < today);

/** What the clan admin reads at noon of that day. */
export const readOn = async (world: MetricsClan, day: string, hours = 12) =>
  rankingOf(await world.adminAt(at(day, hours)));

/** Each Family as `[name, score, position]`, in the order of the answer. */
export const told = ({ families }: RankingResponse) =>
  families.map(({ name, score, position }) => [name, score, position]);

export const scoreIn = ({ families }: RankingResponse, name: string) =>
  families.find((family) => family.name === name)?.score;

type Seeded = MetricsClan['families'][number];

/** Each Member of that Family has played on those days. */
export async function playedBy(family: Seeded | undefined, days: readonly (readonly string[])[]) {
  for (const [index, member] of (family?.members ?? []).entries()) {
    await seedPlayed(member, days[index] ?? []);
  }
}

/** A Clan with one Family per number, whose Members are all of long before the week of the examples. */
export { clanOf };

/** So many played days in all, shared out among `members` who could play on each of `days`. */
export function sharedOut(count: number, members: number, days: readonly string[]): string[][] {
  const shares = Array.from({ length: members }, () => [] as string[]);
  for (let index = 0; index < count; index += 1) {
    shares[index % members]?.push(days[Math.floor(index / members)] as string);
  }
  return shares;
}

/**
 * Everybody of `seedRoles`, on a clock that is at noon of that day, and who arrived long before it. In
 * «Olivo Uno», the clan admin, the tutor and the kid; in «Olivo Dos», `other` and `otherTutor`.
 */
export async function rolesAt(day: string) {
  const context = await setUp();
  const { world, clock } = context;
  const everybody = [world.admin, world.tutor, world.kid, world.other, world.otherTutor];
  for (const member of everybody) await seedJoined(member, '2025-12-01');
  const goTo = (instant: number) => clock.advance(instant - clock.now());
  goTo(at(day));
  return { ...context, everybody, goTo };
}

export type { Browser };
export { phoneAt };
