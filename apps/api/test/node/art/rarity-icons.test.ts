/**
 * Story 5.3: the signs of rarity against the maps of DESIGN.md, «Colección y Carodex (E05)», which are
 * read from the document. How many are drawn, and with which word, is in `e2e/specs/carodex.spec.ts`;
 * that they are original, a person says it on the contact sheet (D-E05-42).
 */
import { describe, expect, it } from 'vitest';
import { FRIENDSHIP_HEARTS, RARITY_STARS } from '../../../../web/src/app/rarity-icon-maps.ts';
import { read } from '../../support/repo';
import { LEGEND } from './support';

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
const SECTION = DESIGN.split('\n### Colección y Carodex (E05)\n')[1]?.split('\n### ')[0] ?? '';

/** Each map of the section, by the name in the line over it. */
const DESIGNED = new Map(
  [...SECTION.matchAll(/^\*\*`([a-z-]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
    (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
  ),
);

const SIGNS = [...Object.entries(RARITY_STARS), ['friendship', FRIENDSHIP_HEARTS] as const];

it('E05-REQ-66 (control): the document has the star and the hearts', () => {
  expect([...DESIGNED.keys()]).toEqual(['rarity-star', 'friendship-hearts']);
});

describe('the signs of rarity', () => {
  it('E05-REQ-66: a common one is the star of DESIGN.md, and the hearts are the hearts', () => {
    expect(RARITY_STARS.common).toEqual(DESIGNED.get('rarity-star'));
    expect(FRIENDSHIP_HEARTS).toEqual(DESIGNED.get('friendship-hearts'));
  });

  it('E05-REQ-66: the other stars only change its fill, `Y`, to `G` and to `V`', () => {
    const star = DESIGNED.get('rarity-star') ?? [];
    const filled = (letter: string) => star.map((row) => row.replaceAll('Y', letter));

    expect(Object.keys(RARITY_STARS)).toEqual(['common', 'rare', 'very_rare']);
    expect(RARITY_STARS.rare).toEqual(filled('G'));
    expect(RARITY_STARS.very_rare).toEqual(filled('V'));
  });

  it.each(SIGNS)('E05-REQ-66: `%s` is 16×16, with `K` and 4 colours at most', (_, map) => {
    const letters = new Set([...map.join('')].filter((letter) => letter !== '.'));

    expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect(letters).toContain('K');
    expect(letters.size).toBeLessThanOrEqual(4);
    expect([...letters].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });
});
