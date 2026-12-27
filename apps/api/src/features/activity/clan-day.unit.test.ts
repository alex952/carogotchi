import { describe, expect, it } from 'vitest';
import { clanDay, startOfClanDay } from './clan-day';

const HOUR = 3_600_000;

describe('the Clan day', () => {
  // Example G of the design: the first instant of each day, around both clock changes.
  it.each([
    ['2027-03-27', '2027-03-28', '2027-03-27T23:00:00Z'],
    ['2027-03-28', '2027-03-29', '2027-03-28T22:00:00Z'],
    ['2027-10-30', '2027-10-31', '2027-10-30T22:00:00Z'],
    ['2027-10-31', '2027-11-01', '2027-10-31T23:00:00Z'],
  ])('E02-REQ-25, 26: %s gives way to %s at %s', (before, day, start) => {
    const instant = Date.parse(start);

    expect(clanDay(instant - 1000)).toBe(before);
    expect(clanDay(instant - 1)).toBe(before);
    expect(clanDay(instant)).toBe(day);
    expect(startOfClanDay(day)).toBe(instant);
  });

  it('E02-REQ-26: the days of the clock changes last 23 and 25 hours', () => {
    expect(startOfClanDay('2027-03-29') - startOfClanDay('2027-03-28')).toBe(23 * HOUR);
    expect(startOfClanDay('2027-11-01') - startOfClanDay('2027-10-31')).toBe(25 * HOUR);
    expect(startOfClanDay('2028-01-01') - startOfClanDay('2027-12-31')).toBe(24 * HOUR);
  });
});
