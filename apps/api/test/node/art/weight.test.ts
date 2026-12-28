/**
 * Story 3.2: the weight of the sprites (E03-REQ-57): `overweight`, and `checkArt` on a temporary
 * folder with the layout of `apps/web`.
 */
import { appendFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  checkArt,
  encodePng,
  MAX_PNG_BYTES,
  MAX_SPRITES_BYTES,
  overweight,
  writeArt,
} from '../../../../web/scripts/art/index.ts';
import {
  type ArtFiles,
  artFiles,
  LEGEND,
  layerText,
  removeTempDirs,
  SPECIES_FILE,
  WEB,
  webDir,
} from './support';

afterAll(removeTempDirs);

const sprites = (name: string) => `public/sprites/${name}`;
const tooHeavy = (name: string, bytes: number) =>
  `apps/web/public/sprites/${name}: weighs ${bytes} bytes, maximum 4096`;
const tooMuch = (bytes: number) => `apps/web/public/sprites: weighs ${bytes} bytes, maximum 153600`;

const weigh = (files: readonly (readonly [string, number])[]) =>
  overweight(new Map(files.map(([name, bytes]) => [sprites(name), bytes])));

/** 37 PNG of 4096 bytes and a style sheet of 2048: 153 600 in all. */
const full = (css: number): [string, number][] => [
  ...Array.from({ length: 37 }, (_, at): [string, number] => [`sheet-${at}.png`, 4096]),
  ['sprites.css', css],
];

describe('overweight', () => {
  it('E03-REQ-57: the limits are 4 KiB for a PNG and 150 KiB for all', () => {
    expect([MAX_PNG_BYTES, MAX_SPRITES_BYTES]).toEqual([4096, 153_600]);
  });

  it('E03-REQ-57: a PNG of 4096 bytes is allowed and one of 4097 is not', () => {
    expect(weigh([['layers.png', 4096]])).toEqual([]);
    expect(weigh([['layers.png', 4097]])).toEqual([tooHeavy('layers.png', 4097)]);
  });

  it('E03-REQ-57: 153 600 bytes in all are allowed and 153 601 are not', () => {
    expect(weigh(full(2048))).toEqual([]);
    expect(weigh(full(2049))).toEqual([tooMuch(153_601)]);
  });

  it('E03-REQ-57: `sprites.css` has no limit of its own', () => {
    expect(weigh([['sprites.css', 100_000]])).toEqual([]);
  });

  it('E03-REQ-57: one line for each heavy PNG in the order of the map, and the total last', () => {
    expect(
      weigh([
        ['z.png', 5000],
        ['sprites.css', 150_000],
        ['b.png', 100],
        ['a.png', 6000],
      ]),
    ).toEqual([tooHeavy('z.png', 5000), tooHeavy('a.png', 6000), tooMuch(161_100)]);
  });
});

/** A grid of noise, which zlib can hardly shorten, always the same one for a seed. */
function noiseGrid(width: number, height: number, start = 1): string[] {
  let seed = start;
  const letter = () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return LEGEND[seed % LEGEND.length] as string;
  };
  return Array.from({ length: height }, () => Array.from({ length: width }, letter).join(''));
}

/** Layers with 4 frames of noise. */
const noise = (layers: readonly string[]): ArtFiles =>
  Object.fromEntries(
    layers.map((name, at) => [
      `layers/${name}.art.txt`,
      layerText(
        200,
        [0, 1, 2, 3].map((frame) => noiseGrid(32, 32, 1 + at * 4 + frame)),
      ),
    ]),
  );

const heavy = () => ({ ...artFiles(), ...noise(['rain', 'zzz', 'bubbles', 'sparkle']) });
const sizeOf = (web: string, name: string) => statSync(path.join(web, sprites(name))).size;
const total = (web: string) =>
  readdirSync(path.join(web, 'public/sprites')).reduce((sum, name) => sum + sizeOf(web, name), 0);

describe('art:check on a folder', () => {
  it('E03-REQ-57: `art:build` writes a heavy sheet, and `art:check` names it', () => {
    const web = webDir(heavy());

    expect(writeArt(web).length).toBeGreaterThan(0);

    const bytes = sizeOf(web, 'layers.png');
    expect(bytes, 'control: over 4 KiB').toBeGreaterThan(4096);
    expect(checkArt(web)).toEqual([tooHeavy('layers.png', bytes)]);
  });

  it('E03-REQ-57: what is on the disk is weighed, after the other lines', () => {
    const web = webDir(heavy());
    writeArt(web);
    appendFileSync(path.join(web, sprites('sprites.css')), '\n');
    // Other pixels, and noise: it differs from what is generated and it is heavy.
    writeFileSync(path.join(web, sprites('layers.png')), encodePng(noiseGrid(128, 352, 99)));

    const lines = checkArt(web);

    const bytes = sizeOf(web, 'layers.png');
    expect(lines.at(-1)).toBe(tooHeavy('layers.png', bytes));
    const before = lines.slice(0, -1);
    expect(before.filter((line) => line.includes('layers.png'))).toHaveLength(1);
    expect(before.filter((line) => line.includes('sprites.css'))).toHaveLength(1);
    expect(before).toHaveLength(2);
  });

  it('E03-REQ-57: an orphan counts towards the total, and the total is the last line', () => {
    const web = webDir();
    writeArt(web);
    writeFileSync(path.join(web, sprites('notes.txt')), Buffer.alloc(153_600));

    const lines = checkArt(web);

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('notes.txt');
    expect(lines[1]).toBe(tooMuch(total(web)));
  });

  it('E03-REQ-57: only the files of `public/sprites/` are weighed', () => {
    const web = webDir();
    writeArt(web);
    writeFileSync(path.join(web, 'public/other.png'), Buffer.alloc(200_000));

    expect(checkArt(web)).toEqual([]);
  });

  it('E03-REQ-57: with a broken rule it does not weigh', () => {
    const files = heavy();
    const web = webDir(files);
    writeArt(web);
    // A row less of a map: rule 1.
    const species = (files as ArtFiles)[SPECIES_FILE] as string;
    writeFileSync(path.join(web, 'art', SPECIES_FILE), species.replace(`${'.'.repeat(32)}\n`, ''));

    const lines = checkArt(web);

    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((line) => line.includes('weighs'))).toEqual([]);
  });

  it('E03-REQ-57: what is committed is within both limits', () => {
    const names = readdirSync(path.join(WEB, 'public/sprites'));

    const found = overweight(new Map(names.map((name) => [sprites(name), sizeOf(WEB, name)])));

    expect(found).toEqual([]);
  });
});
