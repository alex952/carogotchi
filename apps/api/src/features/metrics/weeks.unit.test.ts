import { describe, expect, it } from 'vitest';
import { latestClosedWeek, weekOf } from './weeks';

const HOUR = 3_600_000;
const MONDAY = '2027-01-04';

describe('the weeks of the Clan', () => {
  it('E02-REQ-123: week n goes from Monday to Sunday, 7 × (n − 1) days after the first', () => {
    expect(weekOf(1, MONDAY)).toEqual({
      number: 1,
      days: [4, 5, 6, 7, 8, 9, 10].map((day) => `2027-01-${String(day).padStart(2, '0')}`),
      start: Date.parse('2027-01-03T23:00:00Z'),
      end: Date.parse('2027-01-10T23:00:00Z'),
    });
    expect(weekOf(5, MONDAY).days[0]).toBe('2027-02-01');
  });

  it.each(['2027-01-04', '2027-01-06', '2027-01-10'])(
    'E02-REQ-123: week 1 contains the opening day %s and may start before it',
    (openingDay) => {
      expect(weekOf(1, openingDay)).toEqual(weekOf(1, MONDAY));
      expect(latestClosedWeek(weekOf(1, MONDAY).end, openingDay)).toBe(1);
    },
  );

  it('E02-REQ-123: a Monday after the Sunday starts another first week', () => {
    expect(weekOf(1, '2027-01-11')).toEqual({ ...weekOf(2, MONDAY), number: 1 });
  });

  it.each([
    ['that lasts 167 hours', 12, '2027-03-21T23:00:00Z', '2027-03-28T22:00:00Z', 167],
    ['after that one', 13, '2027-03-28T22:00:00Z', '2027-04-04T22:00:00Z', 168],
    ['that lasts 169 hours', 43, '2027-10-24T22:00:00Z', '2027-10-31T23:00:00Z', 169],
    ['after that one', 44, '2027-10-31T23:00:00Z', '2027-11-07T23:00:00Z', 168],
  ])('E02-REQ-123: the clocks change in a week %s', (_name, number, start, end, hours) => {
    const week = weekOf(number, MONDAY);

    expect(week).toMatchObject({ start: Date.parse(start), end: Date.parse(end) });
    expect(week.end - week.start).toBe(hours * HOUR);
    expect(latestClosedWeek(week.end - 1, MONDAY)).toBe(number - 1);
    expect(latestClosedWeek(week.end, MONDAY)).toBe(number);
  });

  it('E02-REQ-142: none has closed before the end of the first, nor before the opening', () => {
    expect(latestClosedWeek(weekOf(1, MONDAY).end - 1, MONDAY)).toBe(0);
    expect(latestClosedWeek(Date.parse('2026-01-01T00:00:00Z'), MONDAY)).toBe(0);
  });
});
