/** The streak of each Member. The only module that writes `streaks` (AD-72). */

import { clan } from '@caromagotchi/content/data';
import type { MyCarodex } from '@caromagotchi/contracts/collection';
import {
  daysBetween,
  effectiveStreak,
  isStreakEggDay,
  nextEggAt,
  recordCareDay,
  type StreakState,
  shiftDay,
} from '@caromagotchi/rules/streak';
import type { Batch, Store, VersionIs } from '../../store/store';
import { clanDay } from '../activity/clan-day';

/** What the streak adds to a batch. */
type StreakBatch = Pick<Batch, 'guards' | 'statements'>;

export interface StreakStep extends StreakBatch {
  /** The care reaches a number of days that gives an egg. */
  readonly givesEgg: boolean;
}

/** What a care that does not count adds. */
export const NO_STREAK: StreakStep = { guards: [], statements: [], givesEgg: false };

interface StoredStreak extends StreakState {
  readonly version: number;
}

/** Nobody has a row until their first care (E05-REQ-81). */
async function findStreak(store: Store, memberId: string): Promise<StoredStreak | undefined> {
  const [row] = await store.query<{
    current: number;
    best: number;
    last_day: string | null;
    version: number;
  }>('SELECT current, best, last_day, version FROM streaks WHERE member_id = ?', [memberId]);
  return (
    row && { current: row.current, best: row.best, lastDay: row.last_day, version: row.version }
  );
}

/** Nobody has changed it since it was read. */
const versionOf = (memberId: string, { version }: StoredStreak): VersionIs => ({
  name: 'versionIs',
  table: 'streaks',
  id: memberId,
  version,
});

const NEVER_CARED: StreakState = { current: 0, best: 0, lastDay: null };

/**
 * What a care on the Clan day of `now` does to the streak of its Member. Nothing at all, and no egg,
 * when that day has counted already.
 */
export async function streakOfCare(
  store: Store,
  memberId: string,
  now: number,
): Promise<StreakStep> {
  const stored = await findStreak(store, memberId);
  const before = stored ?? NEVER_CARED;
  const { state, changed } = recordCareDay(before, clanDay(now));
  if (!changed) return NO_STREAK;

  const { current, best, lastDay } = state;
  return {
    // Without a row there is nothing to guard: if two cares insert it, the primary key refuses one.
    guards: stored ? [versionOf(memberId, stored)] : [],
    statements: [
      stored
        ? {
            sql: `UPDATE streaks SET current = ?, best = ?, last_day = ?, version = version + 1
                  WHERE member_id = ?`,
            params: [current, best, lastDay, memberId],
          }
        : {
            sql: `INSERT INTO streaks (current, best, last_day, member_id, version)
                  VALUES (?, ?, ?, ?, 1)`,
            params: [current, best, lastDay, memberId],
          },
    ],
    givesEgg: isStreakEggDay(current, before.best, clan.streakEggDays),
  };
}

/**
 * For the batch that reactivates a Member: moves the last day of their streak by the Clan days that
 * they were away, so that it neither breaks nor grows (E05-REQ-46).
 */
export async function streakReactivation(
  store: Store,
  memberId: string,
  { retiredAt, now }: { readonly retiredAt: number; readonly now: number },
): Promise<StreakBatch> {
  const days = daysBetween(clanDay(retiredAt), clanDay(now));
  const stored = await findStreak(store, memberId);
  if (days <= 0 || !stored?.lastDay) return { guards: [], statements: [] };
  return {
    guards: [versionOf(memberId, stored)],
    statements: [
      {
        sql: 'UPDATE streaks SET last_day = ?, version = version + 1 WHERE member_id = ?',
        params: [shiftDay(stored.lastDay, days), memberId],
      },
    ],
  };
}

/** What the Carodex says of the streak, on the Clan day of `now` (E05-REQ-59). */
export async function streakShown(
  store: Store,
  memberId: string,
  now: number,
): Promise<MyCarodex['streak']> {
  const streak = (await findStreak(store, memberId)) ?? NEVER_CARED;
  const current = effectiveStreak(streak, clanDay(now));
  return { current, nextEggAt: nextEggAt(current, streak.best, clan.streakEggDays) };
}
