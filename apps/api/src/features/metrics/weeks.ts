/** The weeks of the Clan: 7 Clan days from Monday to Sunday (AD-9). */
import { clan } from '@caromagotchi/content/data';
import type { RankingWeek } from '@caromagotchi/contracts/wall';
import { clanDay, startOfClanDay } from '../activity/clan-day';

export interface Week {
  readonly number: number;
  /** From its Monday to its Sunday. */
  readonly days: readonly string[];
  /** The first instant of its Monday. */
  readonly start: number;
  /** The first instant of the next Monday, which is no longer in it. */
  readonly end: number;
}

const DAY = 86_400_000;

/** Counts dates and not hours: the dates of a calendar know nothing of the clock changes. */
const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / DAY;
const dayFrom = (number: number): string => new Date(number * DAY).toISOString().slice(0, 10);

/** The Monday of week 1, the one that contains the opening day. */
function firstMonday(openingDay: string): number {
  const opening = dayNumber(openingDay);
  const daysSinceMonday = (new Date(opening * DAY).getUTCDay() + 6) % 7;
  return opening - daysSinceMonday;
}

/** 0 if none has closed yet. */
export function latestClosedWeek(now: number, openingDay: string = clan.openingDay): number {
  const daysPassed = dayNumber(clanDay(now)) - firstMonday(openingDay);
  return Math.max(0, Math.floor(daysPassed / 7));
}

export function weekOf(number: number, openingDay: string = clan.openingDay): Week {
  const monday = firstMonday(openingDay) + 7 * (number - 1);
  return {
    number,
    days: Array.from({ length: 7 }, (_, index) => dayFrom(monday + index)),
    start: startOfClanDay(dayFrom(monday)),
    end: startOfClanDay(dayFrom(monday + 7)),
  };
}

/**
 * The week that the ranking shows on that Clan day, also before the opening day, and how many of its days
 * have ended: the one that has it in it or, on a Monday, the whole of the one before (R392).
 */
export function weekShown(_today: string): RankingWeek {
  throw new Error('not implemented');
}

/** On how many of the finished days of that week somebody could play, from the Clan day they joined (R420). */
export function possibleDays(_week: RankingWeek, _joinedOn: string): number {
  throw new Error('not implemented');
}
