/**
 * Story 4.1: the icons of the items against the maps of DESIGN.md, «Objetos y Mochila (E04)», which
 * are read from the document. That the page paints them with their colours is in
 * `e2e/specs/backpack.spec.ts`; that they are original, a person says it on the contact sheet.
 */
import { describe, expect, it } from 'vitest';
import { fromArtLegend } from '../../../../web/src/app/art-legend.ts';
import { GIFT_DOT, ITEM_ICONS, UNKNOWN_ITEM } from '../../../../web/src/app/item-icon-maps.ts';
import { read } from '../../support/repo';
import { LEGEND } from './support';

const IDS = (JSON.parse(read('packages/content/src/items.json')) as { id: string }[]).map(
  ({ id }) => id,
);

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
const SECTION = DESIGN.split('\n### Objetos y Mochila (E04)\n')[1]?.split('\n### ')[0] ?? '';

/** Each map of the section, by the name in the line over it. */
const DESIGNED = new Map(
  [...SECTION.matchAll(/^\*\*`([a-z-]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
    (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
  ),
);

const sizeOf = (map: readonly string[]) => map.map((row) => row.length);
const colours = (map: readonly string[]) =>
  new Set([...map.join('')].filter((letter) => letter !== '.'));

describe('the maps of DESIGN.md', () => {
  it('E04-REQ-27 (control): there are nine, in the order of the content, and the dot', () => {
    expect([...DESIGNED.keys()]).toEqual([...IDS.map((id) => `item-${id}`), 'gift-dot']);
  });
});

describe('ITEM_ICONS', () => {
  it('E04-REQ-27: has the ids of the content, in its order', () => {
    expect(Object.keys(ITEM_ICONS)).toEqual(IDS);
  });

  it.each(IDS)('E04-REQ-27: `%s` is the map of DESIGN.md, letter by letter', (id) => {
    expect(ITEM_ICONS[id]).toEqual(DESIGNED.get(`item-${id}`));
  });

  it.each(IDS)('E04-REQ-27: `%s` is 16×16, with `K` and 4 colours at most', (id) => {
    const map = ITEM_ICONS[id] ?? [];

    expect(sizeOf(map)).toEqual(Array(16).fill(16));
    expect(colours(map)).toContain('K');
    expect(colours(map).size).toBeLessThanOrEqual(4);
    expect([...map.join('')].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });

  it('E04-REQ-27: no two are the same, nor the same as that of an item without a drawing', () => {
    const maps = [...Object.values(ITEM_ICONS), UNKNOWN_ITEM].map((map) => map.join('\n'));

    expect(new Set(maps).size).toBe(10);
  });
});

describe('the others', () => {
  it('E04-REQ-25: `GIFT_DOT` is the map of DESIGN.md, of 8×8', () => {
    expect(GIFT_DOT).toEqual(DESIGNED.get('gift-dot'));
    expect(sizeOf(GIFT_DOT)).toEqual(Array(8).fill(8));
  });

  it('E04-REQ-27: `UNKNOWN_ITEM` keeps the rules of the nine', () => {
    expect(sizeOf(UNKNOWN_ITEM)).toEqual(Array(16).fill(16));
    expect(colours(UNKNOWN_ITEM)).toContain('K');
    expect(colours(UNKNOWN_ITEM).size).toBeLessThanOrEqual(4);
  });
});

describe('`fromArtLegend`', () => {
  it('E04-REQ-27: gives each letter of the legend one of its own, and keeps the shape', () => {
    const letters = [...new Set(LEGEND)].join('');
    const [painted = ''] = fromArtLegend([letters]);

    expect(painted).toHaveLength(letters.length);
    expect(new Set(painted).size, 'no two colours become one').toBe(letters.length);
    expect(fromArtLegend(['.'])).toEqual(['.']);
  });

  it('E04-REQ-27: knows `E`, the colour of the spinning top, which the page had not', () => {
    expect(fromArtLegend(['E'])).not.toEqual(['E']);
  });
});
