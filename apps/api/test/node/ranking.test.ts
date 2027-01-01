/**
 * What the segment «Ranking» says and which answer it shows, without a browser: the pure functions of the
 * web (CONTRACTS-8.3.md, R404, R405, R406, R410, R413 and R432).
 */
import type { RankingResponse } from '@caromagotchi/contracts/wall';
import { describe, expect, it } from 'vitest';
import {
  barHeard,
  hasPositions,
  latestRanking,
  rankHeard,
  weekTitle,
} from '../../../web/src/features/wall/ranking.ts';

const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

const familiesAt = (...positions: number[]) =>
  positions.map((position, index) => ({
    id: id(index + 1),
    // The same one in all of them: only the `id` tells them apart.
    name: 'Olivo Uno',
    own: index === 0,
    score: 100 - 5 * position,
    position,
  }));

const CURRENT = {
  kind: 'current',
  firstDay: '2027-01-04',
  lastDay: '2027-01-10',
  finishedDays: 6,
} as const;
const PREVIOUS = { ...CURRENT, kind: 'previous', finishedDays: 7 } as const;
const NEXT = {
  kind: 'current',
  firstDay: '2027-01-11',
  lastDay: '2027-01-17',
  finishedDays: 1,
} as const;

const [SUNDAY, MONDAY, TUESDAY] = [1799582400000, 1799668800000, 1799755200000];

const answer = (
  serverNow: number,
  week: RankingResponse['week'],
  families = familiesAt(1, 1, 2),
): RankingResponse => ({ serverNow, memberId: id(99), week, families });

describe('how a Family is heard (R405)', () => {
  it.each([
    [1, 'Olivo Uno', '1. Familia Olivo Uno'],
    [2, 'Familia Olivo', '2. Familia Olivo'],
    [2, 'familia Olivo', '2. familia Olivo'],
    [3, 'Familia', '3. Familia'],
    [4, 'Familiares Olivo', '4. Familia Familiares Olivo'],
    [5, 'La Familia Olivo', '5. Familia La Familia Olivo'],
    [12, 'FAMILIA OLIVO', '12. FAMILIA OLIVO'],
  ])('E08-REQ-64: in %i, «%s»: «%s»', (position, name, heard) => {
    expect(rankHeard({ position, name })).toBe(heard);
  });
});

describe('the name of a bar (R406)', () => {
  it.each([
    [
      [1, 1, 2],
      ['Puesto 1, compartido', 'Puesto 1, compartido', 'Puesto 2'],
    ],
    [
      [1, 2, 2],
      ['Puesto 1', 'Puesto 2, compartido', 'Puesto 2, compartido'],
    ],
    [[1], ['Puesto 1']],
    [[1, 1, 1], Array(3).fill('Puesto 1, compartido')],
    // As texts, 1 would be in 10 and in 11.
    [
      [1, 10, 11, 11],
      ['Puesto 1', 'Puesto 10', 'Puesto 11, compartido', 'Puesto 11, compartido'],
    ],
  ])('E08-REQ-62: with positions %j', (positions, names) => {
    const families = familiesAt(...positions);
    expect(families.map((family) => barHeard(family, families))).toEqual(names);
  });

  it('E08-REQ-62: a copy of itself is not another one', () => {
    const [family] = familiesAt(1);
    if (!family) throw new Error('there is none');
    expect(barHeard({ ...family }, [family])).toBe('Puesto 1');
  });
});

describe('whether there are positions (R432)', () => {
  const scored = (...scores: number[]) =>
    familiesAt(...scores.map(() => 1)).map((family, index) => ({
      ...family,
      score: scores[index] ?? 0,
    }));

  it.each([
    [[0, 0, 0], false],
    [[0], false],
    [[], false],
    [[5, 0, 0], true],
    [[100], true],
    [[50, 50], true],
  ])('E08-REQ-62: with the scores %j: %s', (scores, expected) => {
    expect(hasPositions(scored(...scores))).toBe(expected);
  });

  it.each([
    ['Olivo Uno', 'Familia Olivo Uno'],
    ['Familia Olivo', 'Familia Olivo'],
    ['familia Olivo', 'familia Olivo'],
    ['Familiares Olivo', 'Familia Familiares Olivo'],
  ])('E08-REQ-64: without them «%s» is heard as «%s»', (name, heard) => {
    expect(rankHeard({ name })).toBe(heard);
  });
});

describe('the title of the week (R404, R413)', () => {
  it.each([
    ['current', CURRENT, familiesAt(1), 'Esta semana'],
    ['previous', PREVIOUS, familiesAt(1), 'La semana pasada'],
    ['current, without Families', CURRENT, [], 'Esta semana'],
    ['previous, without Families', PREVIOUS, [], 'Esta semana'],
  ])('E08-REQ-61: %s', (_, week, families, title) => {
    expect(weekTitle({ week, families })).toBe(title);
  });

  it('E08-REQ-61: by its `kind`, and by nothing else of it', () => {
    const families = familiesAt(1);
    expect(weekTitle({ week: { ...PREVIOUS, finishedDays: 3 }, families })).toBe(
      'La semana pasada',
    );
    expect(weekTitle({ week: { ...CURRENT, finishedDays: 7 }, families })).toBe('Esta semana');
  });
});

describe('which answer stays (R410)', () => {
  const sunday = answer(SUNDAY, CURRENT);
  const monday = answer(MONDAY, PREVIOUS);
  const tuesday = answer(TUESDAY, NEXT);

  it.each([
    ['nothing, and any', undefined, sunday, 'fresh'],
    ['Sunday, and Monday', sunday, monday, 'fresh'],
    ['Monday, and Tuesday', monday, tuesday, 'fresh'],
    ['the sentence, and one with Families', answer(SUNDAY, CURRENT, []), monday, 'fresh'],
    ['one with Families, and the sentence', sunday, answer(MONDAY, PREVIOUS, []), 'fresh'],
    ['Monday, and one of Sunday that is late', monday, sunday, 'shown'],
    ['one, and another a millisecond older', monday, answer(MONDAY - 1, PREVIOUS), 'shown'],
    ['three Families, and two', monday, answer(MONDAY + 1, PREVIOUS, familiesAt(1, 2)), 'fresh'],
    ['two of the same instant', monday, answer(MONDAY, PREVIOUS, familiesAt(1, 2)), 'fresh'],
  ] as const)('E08-REQ-65: %s', (_, shown, fresh, stays) => {
    const before = structuredClone([shown, fresh]);

    const latest = latestRanking(shown, fresh);

    // Whole: nothing of the other one.
    expect(latest).toStrictEqual(stays === 'fresh' ? fresh : shown);
    expect([shown, fresh], 'neither is changed').toStrictEqual(before);
  });
});
