/**
 * «Faltan N citas para el huevo»: how many dates the card «Amistad» says that are left, against the
 * content and the rules (CONTRACTS-7.2.md, R255, D-E07-29).
 */
import { friendship as ofTheGame } from '@caromagotchi/content/data';
import { friendship } from '@caromagotchi/content/friendship';
import { nextEggAt } from '@caromagotchi/rules/friendship';
import { describe, expect, it } from 'vitest';
import { datesToEgg, datesToEggText } from '../../../web/src/features/visit/dates-to-egg.ts';

const left = (points: number, rules = friendship) =>
  datesToEgg({ points, nextEggAt: nextEggAt(points, rules) }, rules);

describe('the dates that are left for the egg', () => {
  it('E07-REQ-48: the web has the content of the server', () => {
    expect(friendship).toEqual(ofTheGame);
  });

  it.each([
    [0, 10],
    [1, 10],
    [2, 9],
    [17, 2],
    [18, 1],
    [19, 1],
    [20, 15],
    [47, 2],
    [48, 1],
    [49, 1],
    [50, 15],
  ])('E07-REQ-48: with %i points, %i', (points, dates) => {
    expect(left(points)).toBe(dates);
  });

  it('E07-REQ-48: without a pair, those of one without points', () => {
    expect(datesToEgg(undefined, friendship)).toBe(left(0));
  });

  it('E07-REQ-48: without a next egg, no number', () => {
    expect(datesToEgg({ points: 50, nextEggAt: null }, friendship)).toBeUndefined();
  });

  it('E07-REQ-48: with other figures, by the most that a date gives, rounded up', () => {
    const rules = { ...friendship, pointsWell: 4, pointsUnwell: 3 };
    expect([0, 1, 4, 5, 19].map((points) => left(points, rules))).toEqual([5, 5, 4, 4, 1]);
    const theOtherWay = { ...friendship, pointsWell: 3, pointsUnwell: 4 };
    expect(left(0, theOtherWay)).toBe(5);
  });

  it.each([friendship, { ...friendship, pointsWell: 4, pointsUnwell: 3 }])(
    'E07-REQ-48: until the egg, a date with one that is well leaves one fewer, and any other never one more',
    (rules) => {
      for (let points = 0; points < 200; points += 1) {
        const now = left(points, rules) ?? 0;
        const next = (gained: number) =>
          points + gained < nextEggAt(points, rules) ? left(points + gained, rules) : 0;
        expect(next(rules.pointsWell), `well, from ${points}`).toBe(now - 1);
        expect(next(rules.pointsUnwell), `unwell, from ${points}`).toBeLessThanOrEqual(now);
      }
    },
  );

  it('E07-REQ-48: with those that are well, the number is the dates that it takes', () => {
    for (let points = 0; points < 200; points += 1) {
      let dates = 0;
      for (let at = points; at < nextEggAt(points, friendship); at += friendship.pointsWell) {
        dates += 1;
      }
      expect(left(points), `from ${points}`).toBe(dates);
    }
  });

  it.each([
    [1, 'Falta 1 cita para el huevo'],
    [2, 'Faltan 2 citas para el huevo'],
    [15, 'Faltan 15 citas para el huevo'],
    [undefined, 'Faltan citas para el huevo'],
  ])('E07-REQ-48: %s is «%s»', (dates, text) => {
    expect(datesToEggText(dates)).toBe(text);
  });
});
