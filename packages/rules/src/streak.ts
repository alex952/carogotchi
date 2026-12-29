/**
 * The streak of care of a Member (AD-72). A day is a text `YYYY-MM-DD` of the Clan, and its arithmetic
 * is that of the calendar, with integers: it knows neither hours nor time zones.
 */

export interface StreakState {
  /** Days in a row, up to `lastDay`. It may be broken by now: see `effectiveStreak`. */
  readonly current: number;
  /** The longest one ever. */
  readonly best: number;
  /** The last day with a care; null without any. */
  readonly lastDay: string | null;
}

/** `streakEggDays` of the content. */
export interface StreakEggDays {
  readonly first: number;
  readonly every: number;
}

export interface CareDayResult {
  readonly state: StreakState;
  /** False when that day, or a later one, had already counted: there is nothing to save. */
  readonly changed: boolean;
}

/** The day before. */
export function previousDay(_day: string): string {
  throw new Error('not implemented');
}

/** The days from one to the other: negative if `to` is before `from`. */
export function daysBetween(_from: string, _to: string): number {
  throw new Error('not implemented');
}

/** That many days later, or earlier with a negative number. */
export function shiftDay(_day: string, _days: number): string {
  throw new Error('not implemented');
}

/** The streak after a care on `today`. */
export function recordCareDay(_state: StreakState, _today: string): CareDayResult {
  throw new Error('not implemented');
}

/**
 * Whether reaching `current` gives an egg. `bestBefore` is the longest streak before the care that
 * reached it: that of `first` comes only once.
 */
export function isStreakEggDay(
  _current: number,
  _bestBefore: number,
  _days: StreakEggDays,
): boolean {
  throw new Error('not implemented');
}

/** The streak as it stands on `today`: 0 if a whole day has gone by without a care. */
export function effectiveStreak(_state: StreakState, _today: string): number {
  throw new Error('not implemented');
}

/** How many days in a row give the next egg. `current` is that of `effectiveStreak`. */
export function nextEggAt(_current: number, _best: number, _days: StreakEggDays): number {
  throw new Error('not implemented');
}
