/**
 * Story 3.4: Trenzo and Farolete against «Trenzo and Farolete» of CONTRACTS-3.4.md, and first its
 * measures, crossings and handles, on invented grids. What only a person can judge is in «Only seen,
 * not measured».
 */
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  buildArt,
  composeSheet,
  type Grid,
  loadSources,
  type SpeciesArt,
  validate,
} from '../../../../web/scripts/art/index.ts';
import {
  besides,
  components,
  crossings,
  enclosed,
  innerInk,
  lettersOf,
  type Pixel,
  pixelsOf,
  runs,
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
  rectangle,
  reference,
  removeTempDirs,
  silhouette,
  WEB,
} from './support';

afterAll(removeTempDirs);

const IDS = ['trenzo', 'farolete'] as const;
type Id = (typeof IDS)[number];
const STAGES = ['egg', 'baby', 'adult'] as const;
const GROWN = ['baby', 'adult'] as const;

interface Card {
  readonly requirement: string;
  readonly palette: string;
  readonly holes: string;
  readonly egg: string;
  readonly baby: readonly [width: number, height: number];
  readonly adult: readonly [width: number, height: number];
}

const CARDS: Record<Id, Card> = {
  trenzo: {
    requirement: 'E03-REQ-68',
    palette: 'KHVCE',
    holes: 'C',
    egg: 'KHVC',
    baby: [18, 14],
    adult: [24, 18],
  },
  farolete: {
    requirement: 'E03-REQ-69',
    palette: 'KBYCG',
    holes: 'Y',
    egg: 'KBY',
    baby: [14, 16],
    adult: [20, 22],
  },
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

/** The one drawing of an egg: one component, away from the outline and in the middle. */
function expectCentral(egg: Grid, letter: string) {
  const pixels = pixelsOf(egg, letter);
  const columns = pixels.map(([, column]) => column);

  expect(components(pixels), 'one drawing').toHaveLength(1);
  expect(besides(egg, pixels, 'K'), 'away from the outline').toEqual([]);
  // The middle of the egg is between columns 15 and 16.
  expect(Math.abs((Math.min(...columns) + Math.max(...columns)) / 2 - 15.5)).toBeLessThanOrEqual(2);
}

const rowsOf = (pixels: readonly Pixel[]) => pixels.map(([row]) => row);

describe('the measures, on invented grids', () => {
  it.each([
    ['one tail over the other all along', ['HHHH', '....', 'VVVV'], 0],
    ['one crossing', ['HHVV', '....', 'VVHH'], 1],
    ['three crossings', ['HHVVHHVV', '........', 'VVHHVVHH'], 3],
    ['a column with no order between two, which does not count', ['HVV', '.H.', 'VVH'], 1],
    ['the same order on both sides of a column without one', ['H.H', '.H.', 'V.V'], 0],
    ['a column with one tail only, which has no order', ['HHV', '...', 'V.H'], 1],
    ['only one tail', ['HHHH', '....', 'HHHH'], 0],
    ['down the rows, with left and right', ['H.V', 'H.V', 'V.H', 'H.V'], 2],
  ])('E03-REQ-68 (measure): crossings of %s', (_, grid, expected) => {
    expect(crossings(grid)).toBe(expected);
  });

  const ring = rectangle(rectangle(blank(), 5, 10, 5, 6, 'K'), 6, 11, 3, 4, '.');

  it.each([
    ['a ring', ring, [12]],
    ['a ring cut by a side', paint(ring, [5, 12, '.']), []],
    ['a ring closed by sides, open only by a corner', paint(ring, [5, 10, '.']), [12]],
    ['two rings', rectangle(rectangle(ring, 20, 2, 3, 3, 'K'), 21, 3, 1, 1, '.'), [12, 1]],
    ['a drawing without any', box(10, 10), []],
    ['a gap against the edge of the grid', ['.K..', 'KK..', '....'], []],
  ] as const)('E03-REQ-69 (measure): the handles of %s', (_, grid, sizes) => {
    expect(enclosed(grid).map((group) => group.length)).toEqual(sizes);
  });
});

describe('the sheets', () => {
  it('E03-REQ-68, E03-REQ-69: the generator makes the 12 PNG, with their sizes and silhouettes', () => {
    const built = buildArt(path.join(WEB, 'art'));
    const names = IDS.flatMap((id) =>
      STAGES.map((stage) => ({ stage, name: `public/sprites/${id}-${stage}` })),
    );

    expect(
      names
        .flatMap(({ name }) => [`${name}.png`, `${name}-silhouette.png`])
        .filter((name) => !built.has(name)),
    ).toEqual([]);
    for (const { name, stage } of names) {
      const sheet = decodePng(built.get(`${name}.png`) as Uint8Array);
      const shadow = decodePng(built.get(`${name}-silhouette.png`) as Uint8Array);
      expect([sheet.width, sheet.height], name).toEqual([128, stage === 'egg' ? 64 : 192]);
      expect(shadow.grid, name).toEqual(silhouette(sheet.grid));
    }
  });
});

describe.each(IDS)('%s', (id) => {
  const card = CARDS[id];
  const requirement = card.requirement;

  it(`${requirement}: ${id} passes the nine rules`, () => {
    art(id);
    expect(
      validate(sources()).filter(({ file }) => file.endsWith(`species/${id}.art.txt`)),
    ).toEqual([]);
  });

  it(`${requirement}: ${id} uses the five colours of its card, all of them`, () => {
    const { egg, baby, adult } = art(id);

    expect(lettersOf(egg, baby.body, adult.body)).toEqual([...card.palette].sort());
  });

  it(`${requirement}: the egg of ${id} has the silhouette of that of Musguín`, () => {
    expect(silhouette(art(id).egg)).toEqual(silhouette(art('musguin').egg));
  });

  it(`${requirement}: the egg of ${id} has its letters, and \`K\` only on the outline`, () => {
    const { egg } = art(id);

    expect(lettersOf(egg)).toEqual([...card.egg].sort());
    expect(innerInk(egg)).toEqual([]);
  });

  it.each(GROWN)(`${requirement}: the holes of the face of the %s of ${id}`, (stage) => {
    const { body, eyes, mouth } = art(id)[stage];

    expect(hole(body, eyes, 12, 4), 'eyes').toEqual([card.holes]);
    expect(hole(body, mouth, 6, 3), 'mouth').toEqual([card.holes]);
  });

  it.each(GROWN)(`${requirement}: the %s of ${id} has its box, centred on row 28`, (stage) => {
    const found = boundingBox(art(id)[stage].body);

    expect([found.width, found.height]).toEqual(card[stage]);
    expect(found.bottom).toBe(28);
    expect(found.left, 'as many empty columns on each side').toBe(31 - found.right);
  });

  it.each(GROWN)(`${requirement}: the %s of ${id} is one piece`, (stage) => {
    expect(components(opaque(art(id)[stage].body))).toHaveLength(1);
  });

  it.each(GROWN)(
    `${requirement}: every frame of the %s of ${id} has the shared glyphs`,
    (stage) => {
      const species = art(id);
      const sheet = composeSheet(sources(), id, stage);

      ROWS.forEach((row, at) => {
        RECIPES[row].forEach((recipe, column) => {
          expect(cell(sheet, at, column), `${row}#${column}`).toEqual(
            reference(species[stage], recipe),
          );
        });
      });
    },
  );
});

describe('the eggs', () => {
  it('E03-REQ-68: the egg of Trenzo is `H` on the left and `V` on the right', () => {
    const { egg } = art('trenzo');
    const wrong = opaque(egg).filter(([row, column]) => {
      const letter = egg[row]?.[column];
      return letter !== 'K' && letter !== 'C' && letter !== (column <= 15 ? 'H' : 'V');
    });

    expect(wrong).toEqual([]);
    expect(pixelsOf(egg, 'H').length).toBeGreaterThan(0);
    expect(pixelsOf(egg, 'V').length).toBeGreaterThan(0);
  });

  it('E03-REQ-68: over them, the egg of Trenzo has one central heart `C`', () => {
    expectCentral(art('trenzo').egg, 'C');
  });

  it('E03-REQ-69: the egg of Farolete has one central window `Y`', () => {
    expectCentral(art('farolete').egg, 'Y');
  });

  it('E03-REQ-69: that window has no bars: no `B` strictly inside the box of its `Y`', () => {
    const { egg } = art('farolete');
    const window = pixelsOf(egg, 'Y');
    const rows = rowsOf(window);
    const columns = window.map(([, column]) => column);
    const bars = pixelsOf(egg, 'B').filter(
      ([row, column]) =>
        row > Math.min(...rows) &&
        row < Math.max(...rows) &&
        column > Math.min(...columns) &&
        column < Math.max(...columns),
    );

    expect(bars).toEqual([]);
  });
});

describe('what tells the baby and the adult', () => {
  it.each([
    ['baby', 1],
    ['adult', 3],
  ] as const)('E03-REQ-68: the %s of Trenzo has %i crossings', (stage, count) => {
    expect(crossings(art('trenzo')[stage].body)).toBe(count);
  });

  it('E03-REQ-68: the baby of Trenzo has no ribbon `E`', () => {
    expect(pixelsOf(art('trenzo').baby.body, 'E')).toEqual([]);
  });

  it('E03-REQ-68: the adult of Trenzo has one ribbon `E`', () => {
    expect(groups(art('trenzo').adult.body, 'E')).toHaveLength(1);
  });

  it.each(GROWN)('E03-REQ-69: the %s of Farolete has one handle, above the eyes', (stage) => {
    const { body, eyes } = art('farolete')[stage];
    const handles = enclosed(body);

    expect(handles).toHaveLength(1);
    expect(Math.max(...rowsOf(handles[0] ?? []))).toBeLessThan(eyes.y);
  });

  it.each(GROWN)('E03-REQ-69: the %s of Farolete has one light `Y`, in its paper `B`', (stage) => {
    const { body } = art('farolete')[stage];
    const light = pixelsOf(body, 'Y');

    // Both holes are all `Y`, so one component holds them.
    expect(components(light)).toHaveLength(1);
    const around = light.flatMap(([row, column]) =>
      [
        body[row - 1]?.[column],
        body[row + 1]?.[column],
        body[row]?.[column - 1],
        body[row]?.[column + 1],
      ].filter((letter) => letter !== 'Y'),
    );
    expect(around).toContain('B');
    expect(around.filter((letter) => letter !== 'B' && letter !== 'K')).toEqual([]);
  });

  it('E03-REQ-69: the baby of Farolete stands on one run and has no tassels `G`', () => {
    const { body } = art('farolete').baby;

    expect([27, 28].map((row) => runs(body[row] as string))).toEqual([1, 1]);
    expect(pixelsOf(body, 'G')).toEqual([]);
  });

  it('E03-REQ-69: the adult of Farolete has two tassels, one on each side, under the light', () => {
    const { body } = art('farolete').adult;
    const tassels = groups(body, 'G');

    expect([27, 28].map((row) => runs(body[row] as string))).toEqual([2, 2]);
    expect(tassels).toHaveLength(2);
    const sides = tassels.map((tassel) => [
      tassel.every(([, column]) => column <= 15),
      tassel.every(([, column]) => column >= 16),
    ]);
    expect(sides.sort()).toEqual([
      [false, true],
      [true, false],
    ]);
    expect(Math.min(...rowsOf(pixelsOf(body, 'G')))).toBeGreaterThan(
      Math.max(...rowsOf(pixelsOf(body, 'Y'))),
    );
  });

  it('E03-REQ-69: the light of the adult of Farolete is larger than that of the baby', () => {
    const { baby, adult } = art('farolete');

    expect(pixelsOf(adult.body, 'Y').length).toBeGreaterThan(pixelsOf(baby.body, 'Y').length);
  });
});
