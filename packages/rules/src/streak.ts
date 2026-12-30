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
export const previousDay = (day: string): string => shiftDay(day, -1);

/** The days from one to the other: negative if `to` is before `from`. */
export const daysBetween = (from: string, to: string): number => dayNumber(to) - dayNumber(from);

/** That many days later, or earlier with a negative number. */
export const shiftDay = (day: string, days: number): string => dayOfNumber(dayNumber(day) + days);

/** The streak after a care on `today`. */
export function recordCareDay(state: StreakState, today: string): CareDayResult {
  const { lastDay } = state;
  // The texts of two days sort as the days do.
  if (lastDay !== null && today <= lastDay) return { state, changed: false };
  const current = lastDay === previousDay(today) ? state.current + 1 : 1;
  return {
    state: { current, best: Math.max(state.best, current), lastDay: today },
    changed: true,
  };
}

/**
 * Whether reaching `current` gives an egg. `bestBefore` is the longest streak before the care that
 * reached it: that of `first` comes only once.
 */
export function isStreakEggDay(
  current: number,
  bestBefore: number,
  { first, every }: StreakEggDays,
): boolean {
  return (current === first && bestBefore < first) || (current > 0 && current % every === 0);
}

/** The streak as it stands on `today`: 0 if a whole day has gone by without a care. */
export function effectiveStreak({ current, lastDay }: StreakState, today: string): number {
  return lastDay !== null && lastDay >= previousDay(today) ? current : 0;
}

/** How many days in a row give the next egg. `current` is that of `effectiveStreak`. */
export function nextEggAt(current: number, best: number, { first, every }: StreakEggDays): number {
  return best < first ? first : (Math.floor(current / every) + 1) * every;
}

// Years are counted from March, so that the day that a leap year adds is the last one of its year,
// and in cycles of 400, after which the Gregorian calendar repeats itself.

const DAYS_OF_400_YEARS = 146_097;

/** The days of a year that starts in March which go before the month `month`, 0 being March. */
const daysBeforeMonth = (month: number): number => Math.floor((153 * month + 2) / 5);

/** The leap days of the first `years` years. */
const leapDays = (years: number): number =>
  Math.floor(years / 4) - Math.floor(years / 100) + Math.floor(years / 400);

/** Which day it is, counting from an arbitrary one. */
function dayNumber(day: string): number {
  const [year, month, dayOfMonth] = day.split('-').map(Number) as [number, number, number];
  const fromMarch = (month + 9) % 12;
  const years = month < 3 ? year - 1 : year;
  return 365 * years + leapDays(years) + daysBeforeMonth(fromMarch) + dayOfMonth - 1;
}

/** The inverse of `dayNumber`. */
function dayOfNumber(number: number): string {
  const cycles = Math.floor(number / DAYS_OF_400_YEARS);
  const ofCycle = number - cycles * DAYS_OF_400_YEARS;
  // Without the leap days gone by, the last one of the cycle included, each year has 365 days.
  const yearOfCycle = Math.floor(
    (ofCycle -
      Math.floor(ofCycle / 1460) +
      Math.floor(ofCycle / 36_524) -
      Math.floor(ofCycle / 146_096)) /
      365,
  );
  const ofYear = ofCycle - (365 * yearOfCycle + leapDays(yearOfCycle));
  const fromMarch = Math.floor((5 * ofYear + 2) / 153);
  const month = fromMarch < 10 ? fromMarch + 3 : fromMarch - 9;
  const year = 400 * cycles + yearOfCycle + (month < 3 ? 1 : 0);
  const dayOfMonth = ofYear - daysBeforeMonth(fromMarch) + 1;
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(dayOfMonth, 2)}`;
}

const pad = (figure: number, length: number): string => String(figure).padStart(length, '0');
