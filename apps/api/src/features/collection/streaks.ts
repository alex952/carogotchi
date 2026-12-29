/** The streak of each Member. The only module that writes `streaks` (AD-72). */

import type { Batch, Store } from '../../store/store';

/** What the streak adds to a batch. */
type StreakBatch = Pick<Batch, 'guards' | 'statements'>;

export interface StreakStep extends StreakBatch {
  /** The care reaches a number of days that gives an egg. */
  readonly givesEgg: boolean;
}

/**
 * What a care on the Clan day of `now` does to the streak of its Member. Nothing at all, and no egg,
 * when that day has counted already.
 */
export async function streakOfCare(
  _store: Store,
  _memberId: string,
  _now: number,
): Promise<StreakStep> {
  throw new Error('not implemented');
}

/**
 * For the batch that reactivates a Member: moves the last day of their streak by the Clan days that
 * they were away, so that it neither breaks nor grows (E05-REQ-46).
 */
export async function streakReactivation(
  _store: Store,
  _memberId: string,
  _away: { readonly retiredAt: number; readonly now: number },
): Promise<StreakBatch> {
  throw new Error('not implemented');
}
