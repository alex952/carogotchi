/** Story 9.2: the sign of a warning against the map of DESIGN.md (CONTRACTS-9.2.md, R543). */
import { describe, expect, it } from 'vitest';
import { WARNING } from '../../../../web/src/app/notice-icon-maps.ts';
import { designed, LEGEND } from './support';

describe('`warning`', () => {
  it('R543: is the one of DESIGN.md, letter by letter', () => {
    expect(WARNING).toEqual(designed('warning'));
  });

  it('R543: is 16×16, with letters of the legend', () => {
    expect(WARNING.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect([...new Set(WARNING.join(''))].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });
});
