/**
 * «Faltan N citas para el huevo»: how many dates the card «Amistad» says that are left, against the
 * content and the rules (CONTRACTS-7.2.md, R255, D-E07-27).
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
    [0, 20],
    [18, 2],
    [19, 1],
    [20, 30],
    [49, 1],
    [50, 30],
  ])('E07-REQ-48: with %i points, %i', (points, dates) => {
    expect(left(points)).toBe(dates);
  });

  it('E07-REQ-48: without a pair, those of one without points', () => {
    expect(datesToEgg(undefined, friendship)).toBe(left(0));
  });

  it('E07-REQ-48: without a next egg, no number', () => {
    expect(datesToEgg({ points: 50, nextEggAt: null }, friendship)).toBeUndefined();
  });

  it('E07-REQ-48: with other figures, by the least that a date gives, rounded up', () => {
    const rules = { ...friendship, pointsWell: 4, pointsUnwell: 3 };
    expect([0, 1, 2, 3, 19].map((points) => left(points, rules))).toEqual([7, 7, 6, 6, 1]);
    const theOtherWay = { ...friendship, pointsWell: 3, pointsUnwell: 4 };
    expect(left(0, theOtherWay)).toBe(7);
  });

  it.each([friendship, { ...friendship, pointsWell: 4, pointsUnwell: 3 }])(
    'E07-REQ-48: until the egg, each date leaves one fewer at least',
    (rules) => {
      for (let points = 0; points < 200; points += 1) {
        for (const gained of [rules.pointsWell, rules.pointsUnwell]) {
          if (points + gained >= nextEggAt(points, rules)) continue;
          expect(left(points + gained, rules), `from ${points}`).toBeLessThan(
            left(points, rules) ?? 0,
          );
        }
      }
    },
  );

  it.each([
    [1, 'Falta 1 cita para el huevo'],
    [2, 'Faltan 2 citas para el huevo'],
    [30, 'Faltan 30 citas para el huevo'],
    [undefined, 'Faltan citas para el huevo'],
  ])('E07-REQ-48: %s is «%s»', (dates, text) => {
    expect(datesToEggText(dates)).toBe(text);
  });
});
