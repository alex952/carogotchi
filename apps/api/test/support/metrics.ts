/**
 * What the tests of story 2.6 share. Its weeks come from the opening day of the content, which a
 * person changes before the game opens: no test may write its dates, unless it replaces the content.
 */
import { clan } from '@caromagotchi/content/data';
import type { AppOptions } from './app';
import { type Browser, newBrowser } from './browser';
import { TestClock } from './clock';
import { testEnv } from './env';
import { clanDay, startOfClanDay } from './seams';
import { DAY, withSession } from './world';

const HOUR = DAY / 24;

const addDays = (day: string, days: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

const daysSinceMonday = (new Date(`${clan.openingDay}T00:00:00Z`).getUTCDay() + 6) % 7;
const FIRST_MONDAY = addDays(clan.openingDay, -daysSinceMonday);

/** A Clan day of a week, from 0 (Monday) to 6 (Sunday). */
export const dayOf = (week: number, index: number): string =>
  addDays(FIRST_MONDAY, 7 * (week - 1) + index);

/** The first instant of a week. */
export const startOf = (week: number): number => startOfClanDay(dayOf(week, 0));

/** The first instant after a week, when it closes. */
export const endOf = (week: number): number => startOf(week + 1);

/** An instant of that day of the week, away from midnight. */
export const during = (week: number, index: number, hour = 12): number =>
  startOfClanDay(dayOf(week, index)) + hour * HOUR;

export function clockAt(instant: number): TestClock {
  const clock = new TestClock();
  clock.advance(instant - clock.now());
  return clock;
}

/** A phone at `instant`, with a session that this Member has just opened. */
export async function phoneAt(
  instant: number,
  member: { id: string; family_id: string },
  familyCodeId: string,
  { pinVerifiedAt = instant, ...options }: AppOptions & { pinVerifiedAt?: number } = {},
) {
  const phone = newBrowser({ clock: clockAt(instant), ...options });
  const seed = { createdAt: instant, lastUsedAt: instant, pinVerifiedAt };
  await withSession(phone, member, familyCodeId, seed);
  return phone;
}

/** `query` goes as it is, such as `?week=1`. */
export const readMetrics = (browser: Browser, query = '', headers: Record<string, string> = {}) =>
  browser.get(`/api/admin/metrics${query}`, headers);

interface Person {
  readonly id: string;
  readonly family_id: string;
}

export interface FactSeed {
  /** Also those of later epics, such as `interaction.help`. */
  readonly type: string;
  readonly at: number;
  /** Nobody, if it was time. */
  readonly actor?: Person;
  readonly owner?: Person;
  readonly carogotchiId?: string;
}

/** A fact as the store saves it. The facts are numbered in the order in which they are seeded. */
export async function seedFact({ type, at, actor, owner = actor, carogotchiId }: FactSeed) {
  await testEnv.DB.prepare(
    `INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id,
       owner_member_id, owner_family_id, clan_day, occurred_at, recorded_at, payload)
     SELECT COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}' FROM activity`,
  )
    .bind(
      // As `transitionId`, so that a change of wellbeing is never told twice.
      carogotchiId && !actor ? `${type}:${carogotchiId}:${at}` : crypto.randomUUID(),
      type,
      actor?.id ?? null,
      actor?.family_id ?? null,
      carogotchiId ?? null,
      owner?.id ?? null,
      owner?.family_id ?? null,
      clanDay(at),
      at,
      at,
    )
    .run();
}

/** The Member took care once on each of those days of the week. */
export async function seedCareOn(member: Person, week: number, days: readonly number[]) {
  for (const day of days) {
    await seedFact({ type: 'care.performed', at: during(week, day), actor: member });
  }
}
