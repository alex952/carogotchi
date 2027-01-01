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

const daysFrom = (first: number, count: number): string[] =>
  Array.from({ length: count }, (_, index) => dayFrom(first + index));

/** From 0, on a Monday, to 6. */
const daysSinceMonday = (number: number): number => (new Date(number * DAY).getUTCDay() + 6) % 7;

/** The Monday of week 1, the one that contains the opening day. */
function firstMonday(openingDay: string): number {
  const opening = dayNumber(openingDay);
  return opening - daysSinceMonday(opening);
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
    days: daysFrom(monday, 7),
    start: startOfClanDay(dayFrom(monday)),
    end: startOfClanDay(dayFrom(monday + 7)),
  };
}

/**
 * The week that the ranking shows on that Clan day, also before the opening day, and how many of its days
 * have ended: the one that has it in it or, on a Monday, the whole of the one before (R392).
 */
export function weekShown(today: string): RankingWeek {
  const number = dayNumber(today);
  const daysEnded = daysSinceMonday(number);
  const isMonday = daysEnded === 0;
  const finishedDays = isMonday ? 7 : daysEnded;
  const monday = number - finishedDays;
  return {
    kind: isMonday ? 'previous' : 'current',
    firstDay: dayFrom(monday),
    lastDay: dayFrom(monday + 6),
    finishedDays,
  };
}

/** The Clan days of that week that count, from its Monday. Never today. */
export function finishedDaysOf({ firstDay, finishedDays }: RankingWeek): readonly string[] {
  return daysFrom(dayNumber(firstDay), finishedDays);
}

/** On how many of the finished days of that week somebody could play, from the Clan day they joined (R420). */
export const possibleDays = (week: RankingWeek, joinedOn: string): number =>
  finishedDaysOf(week).filter((day) => day >= joinedOn).length;
