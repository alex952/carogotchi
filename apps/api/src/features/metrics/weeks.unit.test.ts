import { describe, expect, it } from 'vitest';
import { clanDay } from '../activity/clan-day';
import { finishedDaysOf, latestClosedWeek, possibleDays, weekOf, weekShown } from './weeks';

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

describe('the week that the ranking shows', () => {
  it.each([
    ['2027-01-01T12:00:00Z', '2027-01-01', 'current', '2026-12-28', '2027-01-03', 4],
    ['2027-01-04T12:00:00Z', '2027-01-04', 'previous', '2026-12-28', '2027-01-03', 7],
    ['2027-01-05T12:00:00Z', '2027-01-05', 'current', '2027-01-04', '2027-01-10', 1],
    ['2027-01-07T12:00:00Z', '2027-01-07', 'current', '2027-01-04', '2027-01-10', 3],
    ['2027-01-10T22:59:59Z', '2027-01-10', 'current', '2027-01-04', '2027-01-10', 6],
    ['2027-01-10T23:00:00Z', '2027-01-11', 'previous', '2027-01-04', '2027-01-10', 7],
    ['2027-01-11T22:59:59Z', '2027-01-11', 'previous', '2027-01-04', '2027-01-10', 7],
    ['2027-01-11T23:00:00Z', '2027-01-12', 'current', '2027-01-11', '2027-01-17', 1],
    ['2027-03-28T21:59:59Z', '2027-03-28', 'current', '2027-03-22', '2027-03-28', 6],
    ['2027-03-28T22:00:00Z', '2027-03-29', 'previous', '2027-03-22', '2027-03-28', 7],
    ['2027-10-31T22:59:59Z', '2027-10-31', 'current', '2027-10-25', '2027-10-31', 6],
    ['2027-10-31T23:00:00Z', '2027-11-01', 'previous', '2027-10-25', '2027-10-31', 7],
  ])('R392: at %s, which is %s, the %s one from %s', (at, day, kind, firstDay, lastDay, ended) => {
    const today = clanDay(Date.parse(at));

    expect(today).toBe(day);
    expect(weekShown(today)).toStrictEqual({ kind, firstDay, lastDay, finishedDays: ended });
  });

  it('R392: its finished days go on from one year to the next and never have today', () => {
    expect(finishedDaysOf(weekShown('2027-01-03'))).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
    expect(finishedDaysOf(weekShown('2027-01-04')).at(-1)).toBe('2027-01-03');
    expect(finishedDaysOf(weekShown('2027-01-05'))).toEqual(['2027-01-04']);
  });

  it.each(['2027-03-29', '2027-11-01'])(
    'R392: each day is there once in the week whose clocks change, seen on %s',
    (monday) => {
      const days = finishedDaysOf(weekShown(monday));

      expect(new Set(days).size).toBe(7);
      expect([days[0], days[6]]).toEqual([weekShown(monday).firstDay, weekShown(monday).lastDay]);
    },
  );

  it.each([
    ['2027-01-01', 3, 7],
    ['2027-01-04', 3, 7],
    ['2027-01-05', 2, 6],
    ['2027-01-06', 1, 5],
    ['2027-01-07', 0, 4],
    ['2027-01-10', 0, 1],
    ['2027-01-11', 0, 0],
    ['2027-01-12', 0, 0],
  ])(
    'R420: whoever arrived on %s has %i possible days on Thursday, %i on Monday',
    (joinedOn, onThursday, onMonday) => {
      expect(possibleDays(weekShown('2027-01-07'), joinedOn)).toBe(onThursday);
      expect(possibleDays(weekShown('2027-01-11'), joinedOn)).toBe(onMonday);
    },
  );
});
