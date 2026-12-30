/** The streak of care (story 5.2, AD-72): the examples of CONTRACTS-5.2.md and any calendar. */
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
} from '../src/streak';
import { deepFreeze } from './support/fixtures';
import { SEEDS, seeded } from './support/random';

const DAY = 86_400_000;
const EGGS = clan.streakEggDays;
const NEVER: StreakState = { current: 0, best: 0, lastDay: null };

/** The reference: `Date` in UTC, which the rules may not use. */
const dayOf = (instant: number) => new Date(instant).toISOString().slice(0, 10);
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const later = (day: string, days: number) => dayOf(utc(day) + days * DAY);

/** Every day from the first to the last one, both included. */
const daysFrom = (first: string, last: string) =>
  Array.from({ length: (utc(last) - utc(first)) / DAY + 1 }, (_, index) => later(first, index));

/** A Member who cares, or not, on each day from `first`. Returns the days, from 1, that give an egg. */
function live(cares: readonly boolean[], first = '2027-01-04') {
  let state = NEVER;
  const eggs: number[] = [];
  for (const [index, care] of cares.entries()) {
    if (!care) continue;
    const { state: next, changed } = recordCareDay(deepFreeze({ ...state }), later(first, index));
    if (changed && isStreakEggDay(next.current, state.best, EGGS)) eggs.push(index + 1);
    state = next;
  }
  return { state, eggs };
}

const every = (days: number, on: number, off: number) =>
  Array.from({ length: days }, (_, index) => index % (on + off) < on);

it('E05-REQ-37 (D-E05-02): the content gives an egg at 3 and then every 7', () => {
  expect(EGGS).toEqual({ first: 3, every: 7 });
});

describe('the arithmetic of the days (E05-REQ-36)', () => {
  it.each([
    ['2027-02-01', '2027-01-31'],
    ['2027-03-01', '2027-02-28'],
    ['2028-03-01', '2028-02-29'],
    ['2028-01-01', '2027-12-31'],
    ['2027-03-29', '2027-03-28'],
    ['2027-03-28', '2027-03-27'],
    ['2027-11-01', '2027-10-31'],
    ['2027-10-31', '2027-10-30'],
    // A century that is not a leap year, and one that is.
    ['2100-03-01', '2100-02-28'],
    ['2000-03-01', '2000-02-29'],
  ])('E05-REQ-36, E05-REQ-50: the day before %s is %s', (day, before) => {
    expect(previousDay(day)).toBe(before);
    expect(daysBetween(before, day)).toBe(1);
    expect(shiftDay(before, 1)).toBe(day);
  });

  it('E05-REQ-36: agrees with `Date.UTC` on every day of 2027 and 2028, both ways', () => {
    const days = daysFrom('2027-01-01', '2028-12-31');
    expect(days).toHaveLength(365 + 366);
    for (const [index, day] of days.entries()) {
      expect(previousDay(day), `before ${day}`).toBe(later(day, -1));
      expect(shiftDay(day, 1), `after ${day}`).toBe(later(day, 1));
      expect(shiftDay(day, -1), `one less than ${day}`).toBe(later(day, -1));
      expect(shiftDay('2027-01-01', index), `${index} days on`).toBe(day);
      expect(shiftDay('2028-12-31', index - 730), `up to ${day}`).toBe(day);
      expect(daysBetween('2027-01-01', day)).toBe(index);
      expect(daysBetween(day, '2027-01-01')).toBe(index === 0 ? 0 : -index);
    }
  });

  it.each(SEEDS)('E05-REQ-36: any two days: moving by what is between them (%i)', (start) => {
    const random = seeded(start);
    for (let i = 0; i < 500; i += 1) {
      const [from, days] = [later('2027-01-01', random.int(-9000, 40_000)), random.int(-900, 900)];
      const to = later(from, days);

      expect(shiftDay(from, days), `${from} and ${days}`).toBe(to);
      expect(daysBetween(from, to), `from ${from} to ${to}`).toBe(days);
    }
  });

  it('E05-REQ-46: 0 days move nothing', () => {
    expect(shiftDay('2028-02-29', 0)).toBe('2028-02-29');
    expect(daysBetween('2028-02-29', '2028-02-29')).toBe(0);
  });
});

describe('a day with a care (E05-REQ-34, E05-REQ-35)', () => {
  const state = { current: 4, best: 9, lastDay: '2027-03-27' };

  it('E05-REQ-34: the first one ever makes 1', () => {
    expect(recordCareDay(deepFreeze({ ...NEVER }), '2027-01-04')).toEqual({
      state: { current: 1, best: 1, lastDay: '2027-01-04' },
      changed: true,
    });
  });

  it('E05-REQ-34: the day after the last one adds 1, and leaves a longer `best`', () => {
    expect(recordCareDay(deepFreeze(state), '2027-03-28')).toEqual({
      state: { current: 5, best: 9, lastDay: '2027-03-28' },
      changed: true,
    });
  });

  it('E05-REQ-34: `best` goes up only once it is passed', () => {
    const at = (current: number) =>
      recordCareDay({ current, best: 9, lastDay: '2027-10-30' }, '2027-10-31').state.best;

    expect([at(7), at(8), at(9)]).toEqual([9, 9, 10]);
  });

  it.each(['2027-03-29', '2027-04-27', '2028-03-28'])(
    'E05-REQ-34, E05-REQ-53: after a whole day without any, on %s, it starts at 1',
    (today) => {
      expect(recordCareDay(deepFreeze(state), today)).toEqual({
        state: { current: 1, best: 9, lastDay: today },
        changed: true,
      });
    },
  );

  it.each(['2027-03-27', '2027-03-26', '2027-02-28', '2026-12-31'])(
    'E05-REQ-35: on %s, that day or an earlier one, nothing changes',
    (today) => {
      expect(recordCareDay(deepFreeze({ ...state }), today)).toEqual({ state, changed: false });
    },
  );

  it.each([
    ['the end of a month', '2027-04-30', '2027-05-01'],
    ['the end of a February', '2027-02-28', '2027-03-01'],
    ['the 29th of February', '2028-02-29', '2028-03-01'],
    ['the end of a year', '2027-12-31', '2028-01-01'],
    ['the day of 23 hours', '2027-03-28', '2027-03-29'],
    ['the day of 25 hours', '2027-10-31', '2027-11-01'],
  ])('E05-REQ-34, E05-REQ-36: goes on over %s', (_, lastDay, today) => {
    expect(recordCareDay({ current: 2, best: 2, lastDay }, today).state).toEqual({
      current: 3,
      best: 3,
      lastDay: today,
    });
  });

  it('E05-REQ-34: 28 February of a leap year and 1 March are not in a row', () => {
    const lastDay = '2028-02-28';

    expect(recordCareDay({ current: 2, best: 2, lastDay }, '2028-03-01').state.current).toBe(1);
  });
});

describe('the days that give an egg (E05-REQ-37)', () => {
  it.each([
    [2, 2, false],
    [3, 0, true],
    [3, 2, true],
    [3, 3, false],
    [3, 20, false],
    [4, 3, false],
    [6, 6, false],
    [7, 6, true],
    [7, 7, true],
    [7, 30, true],
    [8, 7, false],
    [13, 13, false],
    [14, 13, true],
    [21, 21, true],
    [28, 27, true],
    [1, 0, false],
    [0, 0, false],
  ])('E05-REQ-37: reaching %i with a best of %i before it: %s', (current, bestBefore, gives) => {
    expect(isStreakEggDay(current, bestBefore, EGGS)).toBe(gives);
  });

  it('E05-REQ-37: takes both figures from what it is given', () => {
    const days = { first: 2, every: 5 };
    const given = Array.from({ length: 11 }, (_, index) => index).filter((current) =>
      isStreakEggDay(current, current - 1, days),
    );

    expect(given).toEqual([2, 5, 10]);
  });

  it.each([
    ['56 in a row', every(56, 56, 0), [3, 7, 14, 21, 28, 35, 42, 49, 56]],
    ['3 yes and 1 no, for 56 days', every(56, 3, 1), [3]],
    ['6 yes and 1 no, for 56 days', every(56, 6, 1), [3]],
    ['1 to 7, not the 8th, 9 to 15', every(15, 7, 1), [3, 7, 15]],
    ['1 and 2, not the 3rd, 4 to 6', every(6, 2, 1).with(5, true), [6]],
  ])('D-E05-02, E05-REQ-50: %s', (_, cares, eggs) => {
    expect(live(cares).eggs).toEqual(eggs);
  });
});

describe('any life (E05-REQ-34, E05-REQ-35, E05-REQ-37)', () => {
  it.each(SEEDS)('is the runs of days that it has, whatever the pattern (%i)', (start) => {
    const random = seeded(start);
    for (let life = 0; life < 60; life += 1) {
      const often = random.pick([0.5, 0.8, 0.95]);
      const cares = Array.from({ length: 80 }, () => random.chance(often));
      const first = later('2027-01-01', random.int(0, 700));

      // The definition, by counting: the run that each day belongs to and the longest one before.
      const eggs: number[] = [];
      let [run, best] = [0, 0];
      let state = NEVER;
      for (const [index, care] of cares.entries()) {
        const today = later(first, index);
        const bestBefore = best;
        run = care ? run + 1 : 0;
        best = Math.max(best, run);
        if (care) {
          if ((run === 3 && bestBefore < 3) || run % 7 === 0) eggs.push(index + 1);
          state = recordCareDay(state, today).state;
          expect(state).toEqual({ current: run, best, lastDay: today });
          // As many more as they want on the same day.
          expect(recordCareDay(state, today)).toEqual({ state, changed: false });
        }
        expect(effectiveStreak(state, later(today, 1)), `the day after ${today}`).toBe(run);
      }
      expect(live(cares, first), JSON.stringify(cares)).toEqual({ state, eggs });
    }
  });
});

describe('the streak as it stands (D-E05-10)', () => {
  const state = deepFreeze({ current: 5, best: 8, lastDay: '2027-10-31' });

  it.each([
    ['the same day', '2027-10-31', 5],
    ['the next one, still without a care', '2027-11-01', 5],
    ['two later', '2027-11-02', 0],
    ['a year later', '2028-10-31', 0],
    // A clock behind the last care.
    ['the day before', '2027-10-30', 5],
  ])('on %s', (_, today, current) => {
    expect(effectiveStreak(state, today)).toBe(current);
  });

  it('is 0 for one who has never cared', () => {
    expect(effectiveStreak(NEVER, '2027-01-04')).toBe(0);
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
    [2, 20, 7],
  ])('E05-REQ-50: with %i and a best of %i, the next egg is at %i', (current, best, next) => {
    expect(nextEggAt(current, best, EGGS)).toBe(next);
  });

  it('the next egg is the one that comes if every day has a care', () => {
    for (let best = 0; best <= 30; best += 1) {
      for (let current = 0; current <= best; current += 1) {
        let [reached, longest] = [current, best];
        do {
          longest = Math.max(longest, reached);
          reached += 1;
        } while (!isStreakEggDay(reached, longest, EGGS) && reached < 100);

        expect(nextEggAt(current, best, EGGS), `${current} of ${best}`).toBe(reached);
      }
    }
  });
});
