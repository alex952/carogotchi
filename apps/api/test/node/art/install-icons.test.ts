/**
 * Story 9.1: the two pictograms of the steps of iOS against the maps of DESIGN.md (E09-REQ-13;
 * CONTRACTS-9.1.md, R440). That they are understood, the product owner says it (UXQ-95).
 */
import { describe, expect, it } from 'vitest';
import { INSTALL_ADD, INSTALL_SHARE } from '../../../../web/src/app/install-icon-maps.ts';
import { read } from '../../support/repo';
import { LEGEND } from './support';

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');

/** The map under that name in DESIGN.md. */
function designed(name: string): string[] {
  const map = new RegExp(
    `\\*\\*\`${name}\`\\*\\*[^\\n]*\\n+\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``,
  ).exec(DESIGN)?.[1];
  if (!map) throw new Error(`DESIGN.md has no «${name}»`);
  return map.split('\n');
}

describe.each([
  ['install-share', INSTALL_SHARE],
  ['install-add', INSTALL_ADD],
] as const)('`%s`', (name, map) => {
  it('E09-REQ-13 (R440): is the one of DESIGN.md, letter by letter', () => {
    expect(map).toEqual(designed(name));
  });

  it('E09-REQ-13 (R440): is 16×16, with `K` and letters of the legend', () => {
    expect(map.map((row) => row.length)).toEqual(Array(16).fill(16));
    expect(map.join('')).toContain('K');
    expect([...new Set(map.join(''))].filter((letter) => !LEGEND.includes(letter))).toEqual([]);
  });
});
