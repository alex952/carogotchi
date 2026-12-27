/** Example G: the Clan day in `Europe/Madrid` (E02-REQ-25, E02-REQ-26). */
import { describe, expect, it } from 'vitest';
import { clanDay, startOfClanDay } from '../support/seams';

const HOUR = 3_600_000;

describe('clanDay (E02-REQ-25)', () => {
  it.each([
    ['2027-03-27T22:59:59Z', '2027-03-27'],
    ['2027-03-27T23:00:00Z', '2027-03-28'],
    ['2027-03-28T21:59:59Z', '2027-03-28'],
    ['2027-03-28T22:00:00Z', '2027-03-29'],
    ['2027-10-30T21:59:59Z', '2027-10-30'],
    ['2027-10-30T22:00:00Z', '2027-10-31'],
    ['2027-10-31T22:59:59Z', '2027-10-31'],
    ['2027-10-31T23:00:00Z', '2027-11-01'],
  ])('%s is %s', (instant, day) => {
    expect(clanDay(Date.parse(instant))).toBe(day);
  });

  it('writes month, day and year turns with two digits', () => {
    expect(clanDay(Date.parse('2026-12-31T22:59:59.999Z'))).toBe('2026-12-31');
    expect(clanDay(Date.parse('2026-12-31T23:00:00Z'))).toBe('2027-01-01');
    expect(clanDay(Date.parse('2027-06-04T22:00:00Z'))).toBe('2027-06-05');
  });
});

describe('startOfClanDay (E02-REQ-26)', () => {
  it.each([
    ['2027-01-01', '2026-12-31T23:00:00Z'],
    ['2027-03-28', '2027-03-27T23:00:00Z'],
    ['2027-03-29', '2027-03-28T22:00:00Z'],
    ['2027-07-01', '2027-06-30T22:00:00Z'],
    ['2027-10-31', '2027-10-30T22:00:00Z'],
    ['2027-11-01', '2027-10-31T23:00:00Z'],
  ])('%s starts at %s', (day, instant) => {
    expect(startOfClanDay(day)).toBe(Date.parse(instant));
  });

  it('E02-REQ-25/26: every day of 2027 starts where the one before ends', () => {
    // The calendar of 2027 and the first day of 2028, by plain UTC arithmetic.
    const days = Array.from({ length: 366 }, (_, i) =>
      new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
    );
    expect(days.at(-1)).toBe('2028-01-01');
    const hours = new Map<string, number>();
    let previous = '2026-12-31';
    for (const [i, day] of days.entries()) {
      const start = startOfClanDay(day);
      expect(clanDay(start), day).toBe(day);
      expect(clanDay(start - 1), day).toBe(previous);
      const next = days[i + 1];
      if (next) hours.set(day, (startOfClanDay(next) - start) / HOUR);
      previous = day;
    }
    expect(hours.size).toBe(365);
    const unusual = [...hours].filter(([, length]) => length !== 24);
    expect(unusual).toEqual([
      ['2027-03-28', 23],
      ['2027-10-31', 25],
    ]);
  });
});
