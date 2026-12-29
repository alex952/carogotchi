import { drops } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import { dropEntries } from './drops';
import { nextSeed, pick } from './pick';

const ENTRIES = [
  { value: 'one', weight: 2 },
  { value: 'two', weight: 1 },
  { value: 'three', weight: 3 },
];

describe('pick', () => {
  it('gives each entry as many remainders as its weight, in order', () => {
    const picked = Array.from({ length: 7 }, (_, seed) => pick(ENTRIES, seed));
    expect(picked).toEqual(['one', 'one', 'two', 'three', 'three', 'three', 'one']);
  });

  it('takes the largest seed', () => {
    expect(pick(ENTRIES, 2 ** 32 - 1)).toBe('three');
  });

  it('gives a value that is undefined, and throws only without entries', () => {
    expect(pick([{ value: undefined, weight: 1 }], 0)).toBeUndefined();
    expect(() => pick([], 0)).toThrow('Nothing to pick from');
  });
});

describe('nextSeed', () => {
  it.each([
    [0, 1013904223],
    [39, 1078820698],
    [40, 1080485223],
    [65, 1122098348],
    [85, 1155388848],
    [4294967295, 1012239698],
  ])('of %i is %i', (seed, next) => {
    expect(nextSeed(seed)).toBe(next);
  });

  it('is exact where a plain product would lose digits', () => {
    for (const seed of [2 ** 31 - 1, 2 ** 31, 3_999_999_999]) {
      const exact = (BigInt(seed) * 1664525n + 1013904223n) % 2n ** 32n;
      expect(nextSeed(seed)).toBe(Number(exact));
    }
  });
});

it('dropEntries keeps the order and the weights of each table', () => {
  for (const table of Object.values(drops)) {
    expect(dropEntries(table)).toEqual(
      table.map(({ itemId, weight }) => ({ value: itemId, weight })),
    );
  }
});
