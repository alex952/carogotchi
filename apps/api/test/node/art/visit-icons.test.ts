/**
 * The icons of a visit against the maps of DESIGN.md, «Visitar y ayudar (E06)», which are read from the
 * document. That they are original and are understood, a person says it on the contact sheet
 * (D-E06-44).
 */
import { describe, expect, it } from 'vitest';
import {
  EMOTE_ICON,
  EMOTE_ICONS,
  GIFT_ICON,
  HELP_ICONS,
  MOON,
} from '../../../../web/src/app/visit-icon-maps.ts';
import { read } from '../../support/repo';
import { LEGEND } from './support';

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
const SECTION = DESIGN.split('\n### Visitar y ayudar (E06)\n')[1]?.split('\n### ')[0] ?? '';

/** Each map of the section, by the name in the line over it. */
const DESIGNED = [...SECTION.matchAll(/^\*\*`([a-z-]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
  (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
);

const named = (prefix: string, icons: Readonly<Record<string, readonly string[]>>) =>
  Object.entries(icons).map(([id, icon]) => [`${prefix}-${id}`, icon] as const);

const ICONS: (readonly [string, readonly string[]])[] = [
  ...named('help', HELP_ICONS),
  ['gift', GIFT_ICON],
  ['emote', EMOTE_ICON],
  ['moon', MOON],
  ...named('emote', EMOTE_ICONS),
];

describe('the icons of a visit', () => {
  it('E06-REQ-86: are the twelve of DESIGN.md, letter by letter and in its order', () => {
    expect(DESIGNED, 'control').toHaveLength(12);
    expect(ICONS).toEqual(DESIGNED);
  });

  it.each(ICONS)('E06-REQ-86: `%s` is 16×16, with `K` and 4 colours at most', (_, map) => {
    const letters = new Set([...map.join('')].filter((letter) => letter !== '.'));

    expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect(letters).toContain('K');
    expect(letters.size).toBeLessThanOrEqual(4);
    expect([...letters].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });
});
