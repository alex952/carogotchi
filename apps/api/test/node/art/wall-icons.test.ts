/**
 * The five icons of the Muro against the maps of DESIGN.md (E08-REQ-21; CONTRACTS-8.1.md, «Art»). That
 * they are understood, the product owner says it on the contact sheet (UXQ-131).
 */
import { describe, expect, it } from 'vitest';
import { LEGEND } from './support';
import { DESIGNED_WALL_ICONS, drawingsOfTheWeb, WALL_ICON_NAMES } from './wall-maps';

const drawings = await drawingsOfTheWeb();

describe('the maps of DESIGN.md', () => {
  it('E08-REQ-21 (control): are five, in their order', () => {
    expect([...DESIGNED_WALL_ICONS.keys()]).toEqual(WALL_ICON_NAMES);
  });

  it('E08-REQ-21 (control): the icons of the web are read, those of before among them', () => {
    const names = drawings.map(({ name }) => name);
    expect(names).toContain('GIFT_ICON');
    expect(names).toContain('TAB_ICONS.tab-wall');
  });

  it.each(WALL_ICON_NAMES)('E08-REQ-21: `%s` is 16×16, with `K` and 4 colours at most', (name) => {
    const map = DESIGNED_WALL_ICONS.get(name) ?? [];
    const letters = new Set([...map.join('')].filter((letter) => letter !== '.'));

    expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect(letters).toContain('K');
    expect(letters.size).toBeLessThanOrEqual(4);
    expect([...letters].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });
});

describe('the icons of the web', () => {
  it.each(WALL_ICON_NAMES)('E08-REQ-21: `%s` is there, letter by letter, once', (name) => {
    const wanted = DESIGNED_WALL_ICONS.get(name)?.join('\n');
    const found = drawings.filter(({ map }) => map.join('\n') === wanted);

    expect(found.map((one) => one.name)).toHaveLength(1);
  });

  it('E08-REQ-21: no two of all of them are the same', () => {
    const seen = drawings.map(({ map }) => map.join('\n'));
    for (const map of DESIGNED_WALL_ICONS.values()) {
      expect(seen.filter((one) => one === map.join('\n')).length).toBeLessThanOrEqual(1);
    }
  });
});
