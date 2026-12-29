/**
 * Story 3.3: the five Species of the repository against «The sheets» and «The five Species» of
 * CONTRACTS-3.3.md, and first the measures of `shapes.ts` on invented grids. What only a person can
 * judge is in «Only seen, not measured».
 */
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { species as content } from '@caromagotchi/content/data';
import { afterAll, describe, expect, it } from 'vitest';
import {
  buildArt,
  checkArt,
  composeSheet,
  type Grid,
  loadSources,
  type SpeciesArt,
  type SpeciesStage,
  validate,
} from '../../../../web/scripts/art/index.ts';
import {
  besides,
  components,
  innerInk,
  lettersOf,
  peaks,
  pixelsOf,
  runs,
  shellLines,
} from './shapes';
import {
  blank,
  boundingBox,
  box,
  cell,
  decodePng,
  paint,
  RECIPES,
  ROWS,
  realWebCopy,
  rectangle,
  reference,
  removeTempDirs,
  silhouette,
  tempDir,
  WEB,
} from './support';

afterAll(removeTempDirs);

const IDS = ['nubelo', 'rocalin', 'chispin', 'caracola', 'lunilla'] as const;
type Id = (typeof IDS)[number];
const STAGES = ['egg', 'baby', 'adult'] as const;
const GROWN = ['baby', 'adult'] as const;
/** Every Species of the repository: those here, Musguín and, from story 3.4, those of friendship. */
const ALL = [...IDS, 'musguin', 'trenzo', 'farolete'].sort();

interface Card {
  readonly palette: string;
  readonly holes: string;
  readonly egg: readonly [background: string, drawing: string];
  readonly baby: readonly [width: number, height: number];
  readonly adult: readonly [width: number, height: number];
}

const CARDS: Record<Id, Card> = {
  nubelo: { palette: 'KCSMH', holes: 'C', egg: ['C', 'S'], baby: [18, 15], adult: [24, 16] },
  rocalin: { palette: 'KTMLC', holes: 'M', egg: ['M', 'T'], baby: [16, 15], adult: [22, 16] },
  chispin: { palette: 'KGYBC', holes: 'G', egg: ['G', 'Y'], baby: [14, 16], adult: [20, 22] },
  caracola: { palette: 'KPRCH', holes: 'C', egg: ['P', 'R'], baby: [20, 15], adult: [24, 18] },
  lunilla: { palette: 'KVHCY', holes: 'C', egg: ['V', 'C'], baby: [16, 14], adult: [24, 18] },
};

let loaded: ReturnType<typeof loadSources> | undefined;
function sources() {
  loaded ??= loadSources(path.join(WEB, 'art'));
  return loaded;
}

function art(id: string): SpeciesArt {
  const found = sources().species.get(id);
  expect(found, `apps/web/art/species/${id}.art.txt`).toBeDefined();
  return found as SpeciesArt;
}

const opaque = (grid: Grid) => pixelsOf(grid, 'KNTMCPRBGYLFSEHV');
const groups = (grid: Grid, letters: string) => components(pixelsOf(grid, letters));

/** The pixels of a hole of the face, as letters. */
const hole = (body: Grid, at: { x: number; y: number }, width: number, height: number) => [
  ...new Set(
    body.slice(at.y, at.y + height).flatMap((line) => [...line.slice(at.x, at.x + width)]),
  ),
];

/** How far the middle of the hole of the eyes is to the right of the middle of the box. */
const eyesRight = ({ body, eyes }: SpeciesStage) => {
  const { left, right } = boundingBox(body);
  return eyes.x + 5.5 - (left + right) / 2;
};

/** The pixels of the egg that are not on its outline, by column. */
function inside(egg: Grid): Map<number, number[]> {
  const columns = new Map<number, number[]>();
  for (const [row, column] of opaque(egg)) {
    if (egg[row]?.[column] === 'K') continue;
    columns.set(column, [...(columns.get(column) ?? []), row]);
  }
  return columns;
}

describe('the measures, on invented grids', () => {
  const columns = (...tops: number[]) =>
    tops.reduce<string[]>(
      (grid, top, at) => (top ? rectangle(grid, top, 4 + at, 29 - top, 1, 'K') : grid),
      blank(),
    );

  it.each([
    ['a flat top', [10, 10, 10], 1],
    ['both ends', [10, 12, 10], 2],
    ['a step, which is one peak', [10, 10, 12, 12], 1],
    ['three, with steps between them', [12, 10, 12, 13, 9, 9, 13, 11, 14], 3],
    ['a shoulder on the way up', [14, 12, 12, 10, 12], 1],
  ])('E03-REQ-62, E03-REQ-64 (measure): peaks of %s', (_, tops, expected) => {
    expect(peaks(columns(...tops))).toBe(expected);
  });

  it('E03-REQ-62, E03-REQ-63 (measure): runs of a row, of any pixel or of a letter', () => {
    expect(runs('..KK.KLK...K')).toBe(3);
    expect(runs('KLLKLKKL', 'L')).toBe(3);
    expect(runs('....')).toBe(0);
  });

  it('E03-REQ-60, E03-REQ-66 (measure): components touch by a side or a corner', () => {
    const grid = paint(blank(), [1, 1, 'Y'], [2, 2, 'Y'], [2, 3, 'Y'], [2, 5, 'Y'], [9, 9, 'K']);

    expect(groups(grid, 'Y').map((group) => group.length)).toEqual([3, 1]);
    expect(groups(grid, 'YK')).toHaveLength(3);
    expect(groups(grid, 'R')).toEqual([]);
  });

  it('E03-REQ-60 (measure): touching by a side, and the `K` that no outline asks for', () => {
    const body = box(6, 6);
    const [top, left] = [23, 13];
    const marked = paint(body, [top + 2, left + 2, 'K'], [top + 1, left + 1, 'Y']);

    expect(innerInk(body)).toEqual([]);
    expect(innerInk(marked)).toEqual([[top + 2, left + 2]]);
    expect(besides(marked, pixelsOf(marked, 'Y'), 'K')).toHaveLength(1);
    expect(besides(paint(box(8, 8), [24, 15, 'Y']), [[24, 15]], 'K')).toEqual([]);
  });

  it.each([
    ['..KPRPRPRPK..', 5],
    ['..KPPRPPRLRPPK..', 3],
    ['KLRPR', 2],
    ['KKRR', 1],
    ['PPPP', 0],
  ])('E03-REQ-65 (measure): lines of shell of %s, in a row and in a column', (line, expected) => {
    const row = line.padEnd(32, '.');
    const inRow = [row, ...blank().slice(1)];
    const inColumn = blank().map((empty, at) => `${row[at]}${empty.slice(1)}`);

    // Across the line there is one pixel at most, so only the line itself counts.
    expect(shellLines(inRow)).toBe(expected);
    expect(shellLines(inColumn)).toBe(expected);
  });
});

describe('the sheets', () => {
  const names = IDS.flatMap((id) =>
    STAGES.flatMap((stage) =>
      ['', '-silhouette'].map((kind) => ({
        id,
        stage,
        kind,
        name: `public/sprites/${id}-${stage}${kind}.png`,
      })),
    ),
  );

  it('E03-REQ-59: the generator makes the six PNG of each of the five, with their sizes', () => {
    const built = buildArt(path.join(WEB, 'art'));

    expect(names.filter(({ name }) => !built.has(name))).toEqual([]);
    for (const { name, stage } of names) {
      const { width, height } = decodePng(built.get(name) as Uint8Array);
      expect([width, height], name).toEqual([128, stage === 'egg' ? 64 : 192]);
    }
    for (const { name, kind } of names) {
      if (kind) continue;
      const sheet = decodePng(built.get(name) as Uint8Array).grid;
      const shadow = built.get(name.replace('.png', '-silhouette.png')) as Uint8Array;
      expect(decodePng(shadow).grid, name).toEqual(silhouette(sheet));
    }
    const files = [...built.keys()].filter((file) => file.startsWith('public/sprites/'));
    expect(files.filter((file) => file.endsWith('.png'))).toHaveLength(53);
    expect(files).toHaveLength(54);
  });

  it('E03-REQ-59: the manifest has the eight Species and the nest is still of Musguín', async () => {
    const written = path.join(tempDir(), 'manifest.ts');
    writeFileSync(written, buildArt(path.join(WEB, 'art')).get('src/scene/manifest.ts') as string);
    const { manifest } = (await import(/* @vite-ignore */ pathToFileURL(written).href)) as {
      manifest: { nestSpecies: string; species: Record<string, unknown> };
    };

    expect(Object.keys(manifest.species).sort()).toEqual(ALL);
    expect(manifest.nestSpecies).toBe('musguin');
  });

  it('E05-REQ-25: the content has the eight Species, each with its sheets', () => {
    expect(content.map(({ id }) => id).sort()).toEqual(ALL);
  });

  it('E03-REQ-59: what is committed is what the sources give, with no problem', () => {
    expect(validate(sources())).toEqual([]);
    expect([...sources().species.keys()].sort()).toEqual(ALL);
    expect(checkArt(realWebCopy())).toEqual([]);
  });

  it('E03-REQ-59: no committed PNG weighs over 4096 bytes, nor all the files over 153 600', () => {
    const built = buildArt(path.join(WEB, 'art'));
    const sizes = [...built.keys()]
      .filter((name) => name.startsWith('public/sprites/'))
      .map((name) => ({ name, bytes: statSync(path.join(WEB, name)).size }));

    expect(sizes).toHaveLength(54);
    expect(sizes.filter(({ name, bytes }) => name.endsWith('.png') && bytes > 4096)).toEqual([]);
    expect(sizes.reduce((total, { bytes }) => total + bytes, 0)).toBeLessThanOrEqual(153_600);
    // Read, so that an empty file does not pass for a light one.
    for (const { name } of names)
      expect(readFileSync(path.join(WEB, name)).length).toBeGreaterThan(0);
  });
});

describe.each(IDS)('%s', (id) => {
  const card = CARDS[id];

  it(`E03-REQ-61: ${id} passes the nine rules`, () => {
    art(id);
    expect(
      validate(sources()).filter(({ file }) => file.endsWith(`species/${id}.art.txt`)),
    ).toEqual([]);
  });

  it(`E03-REQ-62 to E03-REQ-66: ${id} uses the five colours of its card, all of them`, () => {
    const { egg, baby, adult } = art(id);

    expect(lettersOf(egg, baby.body, adult.body)).toEqual([...card.palette].sort());
  });

  it(`E03-REQ-60: the egg of ${id} has the silhouette of that of Musguín`, () => {
    expect(silhouette(art(id).egg)).toEqual(silhouette(art('musguin').egg));
  });

  it(`E03-REQ-60: inside, the egg of ${id} has its background and one drawing`, () => {
    const { egg } = art(id);
    const [background, drawing] = card.egg;

    expect(lettersOf(egg)).toEqual(['K', background, drawing].sort());
    expect(groups(egg, drawing), 'one drawing').toHaveLength(1);
    expect(innerInk(egg), '`K` only on the outline').toEqual([]);
  });

  it.each(GROWN)(`E03-REQ-61: the holes of the face of the %s of ${id}`, (stage) => {
    const { body, eyes, mouth } = art(id)[stage];

    expect(hole(body, eyes, 12, 4), 'eyes').toEqual([card.holes]);
    expect(hole(body, mouth, 6, 3), 'mouth').toEqual([card.holes]);
  });

  it.each(GROWN)(`E03-REQ-61: the %s of ${id} has its box, centred on row 28`, (stage) => {
    const found = boundingBox(art(id)[stage].body);

    expect([found.width, found.height]).toEqual(card[stage]);
    expect(found.bottom).toBe(28);
    expect(found.left, 'as many empty columns on each side').toBe(31 - found.right);
  });

  it.each(GROWN)(`E03-REQ-61: the %s of ${id} is one piece`, (stage) => {
    expect(components(opaque(art(id)[stage].body))).toHaveLength(1);
  });

  it.each(GROWN)(`E03-REQ-61: every frame of the %s of ${id} has the shared glyphs`, (stage) => {
    const species = art(id);
    const sheet = composeSheet(sources(), id, stage);

    ROWS.forEach((row, at) => {
      RECIPES[row].forEach((recipe, column) => {
        expect(cell(sheet, at, column), `${row}#${column}`).toEqual(
          reference(species[stage], recipe),
        );
      });
    });
  });
});

describe('the eggs', () => {
  it('E03-REQ-62: the egg of Nubelo has a level band', () => {
    const rowsByColumn = [...inside(art('nubelo').egg)].map(([column, rows]) =>
      rows.filter((row) => art('nubelo').egg[row]?.[column] === 'S'),
    );

    expect(rowsByColumn[0]?.length).toBeGreaterThan(0);
    for (const rows of rowsByColumn) expect(rows).toEqual(rowsByColumn[0]);
  });

  it('E03-REQ-63: the egg of Rocalín has a slanted stripe, from side to side', () => {
    const { egg } = art('rocalin');
    const tops = [...inside(egg)]
      .sort(([a], [b]) => a - b)
      .map(([column, rows]) => rows.find((row) => egg[row]?.[column] === 'T'));

    expect(
      tops.filter((top) => top === undefined),
      'a column without stripe',
    ).toEqual([]);
    expect(tops.at(0), 'higher at one end').not.toBe(tops.at(-1));
  });

  it.each([
    { id: 'chispin', requirement: 'E03-REQ-64' },
    { id: 'caracola', requirement: 'E03-REQ-65' },
    { id: 'lunilla', requirement: 'E03-REQ-66' },
  ] as const)('$requirement, E03-REQ-60: the drawing of $id is central', ({ id }) => {
    const { egg } = art(id);
    const drawing = CARDS[id].egg[1];
    const pixels = pixelsOf(egg, drawing);
    const columns = pixels.map(([, column]) => column);

    expect(pixels.length).toBeGreaterThan(0);
    expect(besides(egg, pixels, 'K'), 'away from the outline').toEqual([]);
    // The middle of the egg is between columns 15 and 16.
    expect(Math.abs((Math.min(...columns) + Math.max(...columns)) / 2 - 15.5)).toBeLessThanOrEqual(
      2,
    );
  });
});

/** Rows 27 and 28 are two runs, the feet, and row 26 joins them. */
function expectFeet(body: Grid) {
  expect([27, 28].map((row) => runs(body[row] as string))).toEqual([2, 2]);
  expect(runs(body[26] as string), 'the feet are 2 px high').toBe(1);
}

const mostRunsOfLeaf = (body: Grid) => Math.max(...body.map((line) => runs(line, 'L')));

describe('what tells the baby and the adult', () => {
  it('E03-REQ-62: the baby of Nubelo has three peaks, two feet and no drop', () => {
    const { body } = art('nubelo').baby;

    expect(peaks(body)).toBe(3);
    expectFeet(body);
    expect(pixelsOf(body, 'S')).toEqual([]);
  });

  it('E03-REQ-62: the adult of Nubelo has four peaks, two feet and one drop', () => {
    const { body } = art('nubelo').adult;

    expect(peaks(body)).toBe(4);
    expectFeet(body);
    expect(groups(body, 'S')).toHaveLength(1);
  });

  it.each([
    ['baby', 3],
    ['adult', 5],
  ] as const)('E03-REQ-63: the %s of Rocalín has a fringe of %i blades', (stage, blades) => {
    expect(mostRunsOfLeaf(art('rocalin')[stage].body)).toBe(blades);
  });

  it('E03-REQ-64: the baby of Chispín has a crest of one point and no belly', () => {
    const { body } = art('chispin').baby;

    expect(peaks(body)).toBe(1);
    expect(pixelsOf(body, 'Y')).toEqual([]);
  });

  it('E03-REQ-64: the adult of Chispín has three points and a belly under the mouth', () => {
    const { body, mouth } = art('chispin').adult;
    const belly = pixelsOf(body, 'Y');

    expect(peaks(body)).toBe(3);
    expect(groups(body, 'Y')).toHaveLength(1);
    expect(Math.min(...belly.map(([row]) => row))).toBeGreaterThan(mouth.y + 2);
  });

  it.each([
    ['baby', 4],
    ['adult', 6],
  ] as const)(
    'E03-REQ-65: the %s of Caracola looks out on the right of a shell of %i lines',
    (stage, lines) => {
      const found = art('caracola')[stage];

      expect(eyesRight(found)).toBeGreaterThanOrEqual(2);
      expect(shellLines(found.body)).toBeGreaterThanOrEqual(lines);
    },
  );

  it('E03-REQ-65: the shell of the adult of Caracola has one turn more, which a line crosses twice', () => {
    const { baby, adult } = art('caracola');

    expect(shellLines(adult.body)).toBeGreaterThanOrEqual(shellLines(baby.body) + 2);
  });

  it('E03-REQ-66: the baby of Lunilla has no spots', () => {
    expect(pixelsOf(art('lunilla').baby.body, 'Y')).toEqual([]);
  });

  it('E03-REQ-66: the adult of Lunilla has one spot of 6 pixels at most on each wing', () => {
    const spots = groups(art('lunilla').adult.body, 'Y');

    expect(spots).toHaveLength(2);
    for (const spot of spots) expect(spot.length).toBeLessThanOrEqual(6);
    const sides = spots.map((spot) => [
      spot.every(([, column]) => column <= 15),
      spot.every(([, column]) => column >= 16),
    ]);
    expect(sides.sort()).toEqual([
      [false, true],
      [true, false],
    ]);
  });
});
