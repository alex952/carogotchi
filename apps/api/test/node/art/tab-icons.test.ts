/**
 * Story 3.4: `TAB_ICONS` against the five maps of DESIGN.md, «Iconos de pestaña» (CONTRACTS-3.4.md,
 * «The tab icons»). The maps are read from the document, so that they are not written a third time.
 * The colours with which `TabIcon` paints are not testable until a screen shows one.
 */
import { describe, expect, it } from 'vitest';
import { TAB_ICONS } from '../../../../web/src/app/tab-icon-maps.ts';
import { read } from '../../support/repo';
import { LEGEND } from './support';

/** In the order of the tab bar. */
const NAMES = ['tab-home', 'tab-backpack', 'tab-clan', 'tab-wall', 'tab-carodex'] as const;

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
const SECTION = DESIGN.split('#### Iconos de pestaña (16×16)')[1]?.split('\n#### ')[0] ?? '';

/** Each map of the section, by the name in the line over it. */
const DESIGNED = new Map(
  [...SECTION.matchAll(/^\*\*`(tab-[a-z]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
    (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
  ),
);

describe('the maps of DESIGN.md', () => {
  it('E03-REQ-71 (control): there are five, in the order of the tab bar, of 16×16', () => {
    expect([...DESIGNED.keys()]).toEqual(NAMES);
    for (const [name, map] of DESIGNED) {
      expect(
        map.map((row) => row.length),
        name,
      ).toEqual(Array(16).fill(16));
    }
  });
});

describe('TAB_ICONS', () => {
  it('E03-REQ-71: has the five names, in the order of the tab bar', () => {
    expect(Object.keys(TAB_ICONS)).toEqual(NAMES);
  });

  it.each(NAMES)('E03-REQ-71: `%s` is the map of DESIGN.md, letter by letter', (name) => {
    expect(TAB_ICONS[name]).toEqual(DESIGNED.get(name));
  });

  it.each(NAMES)('E03-REQ-71: `%s` is 16×16, with letters of the single legend', (name) => {
    const map = TAB_ICONS[name];

    expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect([...map.join('')].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
    expect(map.join(''), 'something is drawn').toMatch(/[^.]/);
  });

  it('E03-REQ-71: no two of the five are the same', () => {
    expect(new Set(Object.values(TAB_ICONS).map((map) => map.join('\n'))).size).toBe(5);
  });
});
