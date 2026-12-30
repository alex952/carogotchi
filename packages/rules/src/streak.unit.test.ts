import { clan } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  effectiveStreak,
  isStreakEggDay,
  nextEggAt,
  previousDay,
  recordCareDay,
  type StreakState,
  shiftDay,
} from './streak';

const EGG_DAYS = clan.streakEggDays;
const NEVER: StreakState = { current: 0, best: 0, lastDay: null };

/** Every day of those years, written out month by month. */
function calendar(first: number, last: number): string[] {
  const days: string[] = [];
  for (let year = first; year <= last; year += 1) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (const [month, length] of lengths.entries()) {
      for (let day = 1; day <= length; day += 1) {
        days.push([year, month + 1, day].map((part) => String(part).padStart(2, '0')).join('-'));
      }
    }
  }
  return days;
}

describe('the calendar', () => {
  // 2000 is a leap year and 2100 is not; the other years are those in which the game is played.
  it.each([
    [1999, 2001],
    [2026, 2032],
    [2099, 2101],
  ])('goes from each day to the next, and back, from %i to %i', (first, last) => {
    const days = calendar(first, last);
    const start = days[0] as string;
    for (const [index, day] of days.entries()) {
      expect(shiftDay(start, index)).toBe(day);
      expect(shiftDay(day, -index)).toBe(start);
      expect(daysBetween(start, day)).toBe(index);
      expect(daysBetween(day, start)).toBe(index === 0 ? 0 : -index);
      if (index > 0) expect(previousDay(day)).toBe(days[index - 1]);
    }
  });

  it('goes over the 400 years after which it repeats itself', () => {
    expect(daysBetween('2000-02-29', '2400-02-29')).toBe(146_097);
    expect(shiftDay('2000-02-29', 146_097)).toBe('2400-02-29');
    expect(shiftDay('2400-03-01', -146_097)).toBe('2000-03-01');
  });

  it.each([
    ['2027-02-01', '2027-01-31'],
    ['2027-03-01', '2027-02-28'],
    ['2028-03-01', '2028-02-29'],
    ['2028-01-01', '2027-12-31'],
    ['2027-03-29', '2027-03-28'],
    ['2027-03-28', '2027-03-27'],
    ['2027-11-01', '2027-10-31'],
    ['2027-10-31', '2027-10-30'],
  ])('the day before %s is %s', (day, before) => {
    expect(previousDay(day)).toBe(before);
  });
});

describe('recordCareDay', () => {
  const state: StreakState = { current: 2, best: 5, lastDay: '2027-03-31' };

  it.each([
    ['the same day', '2027-03-31', state, false],
    ['a day before it', '2027-03-30', state, false],
    ['the next day', '2027-04-01', { current: 3, best: 5, lastDay: '2027-04-01' }, true],
    ['two days later', '2027-04-02', { current: 1, best: 5, lastDay: '2027-04-02' }, true],
  ])('%s', (_case, today, after, changed) => {
    expect(recordCareDay(state, today)).toEqual({ state: after, changed });
    expect(state).toEqual({ current: 2, best: 5, lastDay: '2027-03-31' });
  });

  it('starts at 1, and the best grows only when it is passed', () => {
    const first = recordCareDay(NEVER, '2027-03-31').state;
    expect(first).toEqual({ current: 1, best: 1, lastDay: '2027-03-31' });
    expect(recordCareDay(first, '2027-04-01').state).toMatchObject({ current: 2, best: 2 });
  });
});

describe('the days that give an egg', () => {
  /** On which of those days with a care, or without one, an egg comes. The first day is 1. */
  function eggsOf(cares: readonly boolean[]): number[] {
    let state = NEVER;
    return cares.flatMap((cared, index) => {
      if (!cared) return [];
      const { best } = state;
      state = recordCareDay(state, shiftDay('2027-01-30', index)).state;
      return isStreakEggDay(state.current, best, EGG_DAYS) ? [index + 1] : [];
    });
  }
  const pattern = (yes: number, no: number, days = 56) =>
    Array.from({ length: days }, (_, index) => index % (yes + no) < yes);
  const daysWithout = (days: number, ...missed: number[]) =>
    Array.from({ length: days }, (_, index) => !missed.includes(index + 1));

  it.each([
    ['56 in a row', pattern(56, 0), [3, 7, 14, 21, 28, 35, 42, 49, 56]],
    ['3 yes and 1 no', pattern(3, 1), [3]],
    ['6 yes and 1 no', pattern(6, 1), [3]],
    ['not the 8th', daysWithout(15, 8), [3, 7, 15]],
    ['not the 3rd', daysWithout(6, 3), [6]],
  ])('%s', (_case, cares, eggs) => {
    expect(eggsOf(cares)).toEqual(eggs);
  });

  it.each([
    [3, 2, true],
    [3, 3, false],
    [2, 1, false],
    [4, 2, false],
    [6, 6, false],
    [7, 6, true],
    [7, 30, true],
    [8, 7, false],
  ])('getting to %i with a best of %i: %s', (current, bestBefore, gives) => {
    expect(isStreakEggDay(current, bestBefore, EGG_DAYS)).toBe(gives);
  });

  it.each([
    [0, 0, 3],
    [2, 2, 3],
    [0, 2, 3],
    [0, 3, 7],
    [3, 3, 7],
    [6, 6, 7],
    [7, 7, 14],
    [13, 13, 14],
    [14, 14, 21],
  ])('after %i, with a best of %i, the next is that of %i', (current, best, next) => {
    expect(nextEggAt(current, best, EGG_DAYS)).toBe(next);
  });
});

it.each([
  ['2027-03-30', 4],
  ['2027-03-31', 4],
  ['2027-04-01', 4],
  ['2027-04-02', 0],
])('on %s the streak that got to 4 on 2027-03-31 is %i', (today, streak) => {
  expect(effectiveStreak({ current: 4, best: 9, lastDay: '2027-03-31' }, today)).toBe(streak);
  expect(effectiveStreak(NEVER, today)).toBe(0);
});
