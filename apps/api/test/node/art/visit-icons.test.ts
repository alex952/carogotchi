/**
 * The icons of a visit against the maps of DESIGN.md, «Visitar y ayudar (E06)», which are read from the
 * document. That they are original and are understood, a person says it on the contact sheet
 * (D-E06-44). Those of story 7.1 are of «Amistad y Cita (E07)», in the same file of maps
 * (CONTRACTS-7.1.md, «Art»).
 */
import { describe, expect, it } from 'vitest';
import * as maps from '../../../../web/src/app/visit-icon-maps.ts';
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

/** Each map of that section, by the name in the line over it. */
const mapsOf = (heading: string, document = DESIGN) => {
  const section = document.split(`\n### ${heading}\n`)[1]?.split('\n### ')[0] ?? '';
  return [...section.matchAll(/^\*\*`([a-z-]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
    (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
  );
};

const DESIGNED = mapsOf('Visitar y ayudar (E06)');
/** That of `date` is the one that the product owner approved, in place of that of DESIGN.md (R202). */
const DESIGNED_E07 = new Map([
  ...mapsOf('Amistad y Cita (E07)'),
  ...mapsOf('Ruled when the tracks met', read('apps/api/test/CONTRACTS-7.1.md')),
]);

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

/** The three of story 7.1, and that of story 7.2 (CONTRACTS-7.2.md, «Art»). */
const ICONS_E07 = [
  ['heart-full', 'HEART_FULL'],
  ['heart-empty', 'HEART_EMPTY'],
  ['date', 'DATE_ICON'],
  ['friendship-egg', 'FRIENDSHIP_EGG'],
] as const;

describe('the icons of the friendship and the date', () => {
  it('E07-REQ-31, E07-REQ-48 (control): the documents have them', () => {
    expect(DESIGNED_E07.get('date')?.[1], 'the approved one').toBe('..KK..KK........');
    for (const [id] of ICONS_E07) expect(DESIGNED_E07.get(id), id).toHaveLength(16);
  });

  it.each(ICONS_E07)('E07-REQ-31, E07-REQ-48: `%s` is `%s`, letter by letter', (id, name) => {
    const made = (maps as Readonly<Record<string, unknown>>)[name];

    expect(made).toEqual(DESIGNED_E07.get(id));
  });

  it.each(ICONS_E07)(
    'E07-REQ-31, E07-REQ-48: `%s` is 16×16, with `K` and 4 colours at most',
    (id) => {
      const map = DESIGNED_E07.get(id) ?? [];
      const letters = new Set([...map.join('')].filter((letter) => letter !== '.'));

      expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
      expect(letters).toContain('K');
      expect(letters.size).toBeLessThanOrEqual(4);
      expect([...letters].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
    },
  );
});
