/**
 * Story 3.2: the layers of the state and of the actions, on the art of this repository.
 * Contracts: `apps/api/test/CONTRACTS-3.2.md`, «The art to draw». `date-hearts`, of story 7.1:
 * `CONTRACTS-7.1.md`, «Art», and DESIGN.md, «Escena de Cita».
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Grid, loadSources } from '../../../../web/scripts/art/index.ts';
import { read } from '../../support/repo';
import { blank, cell, decodePng, paint, WEB } from './support';

const layers = () => loadSources(path.join(WEB, 'art')).layers;

function layer(name: string) {
  const found = layers().get(name);
  if (!found) throw new Error(`there is no \`layers/${name}.art.txt\``);
  return found;
}

interface Pixel {
  readonly row: number;
  readonly column: number;
  readonly letter: string;
}

/** Every pixel of the grid that is not transparent. */
const opaque = (grid: Grid): Pixel[] =>
  grid.flatMap((line, row) =>
    [...line].flatMap((letter, column) => (letter === '.' ? [] : [{ row, column, letter }])),
  );

const lettersOf = (frames: readonly Grid[]) =>
  [...new Set(frames.flatMap((frame) => opaque(frame).map(({ letter }) => letter)))].sort();

const between = (value: number, first: number, last: number) => value >= first && value <= last;
/** Columns 0 to 5 and 26 to 31. */
const atTheSides = ({ column }: Pixel) => column <= 5 || column >= 26;
const aboveOrBeside = (pixel: Pixel) => pixel.row <= 11 || atTheSides(pixel);

/** E03-REQ-79: frames, ms, letters and where the pixels may be. */
const ART: readonly [string, number, number, string, (pixel: Pixel) => boolean][] = [
  ['rain', 2, 400, 'TKE', aboveOrBeside],
  [
    'blanket',
    1,
    200,
    'RCK',
    (pixel) => between(pixel.row, 22, 29) && (pixel.row >= 26 || atTheSides(pixel)),
  ],
  [
    'thermometer',
    1,
    200,
    'CBK',
    ({ row, column }) => between(column, 27, 31) && between(row, 9, 20),
  ],
  ['zzz', 2, 600, 'C', ({ row, column }) => row <= 10 && column >= 19],
  ['bubbles', 2, 300, 'SEC', aboveOrBeside],
  ['bandage', 1, 200, 'PMK', ({ row, column }) => between(row, 2, 9) && column >= 20],
  ['crumbs', 2, 200, 'GYK', atTheSides],
  ['sparkle', 4, 200, 'YC', aboveOrBeside],
];

const BLANKET: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  'KKKK........................KKKK',
  'KCCCK......................KCCCK',
  'KRRRK......................KRRRK',
  'KRRRRK....................KRRRRK',
  'KCCCCCKKKKKKKKKKKKKKKKKKKKCCCCCK',
  'KRRRRRCCCCCCCCCCCCCCCCCCCCRRRRRK',
  'KRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRK',
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
  '................................',
  '................................',
];

const THERMOMETER: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '............................KKK.',
  '............................KCK.',
  '............................KCKK',
  '............................KCK.',
  '............................KBKK',
  '............................KBK.',
  '............................KBKK',
  '............................KBK.',
  '...........................KBBBK',
  '...........................KBCBK',
  '...........................KBBBK',
  '............................KKK.',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
];

const ZZZ: readonly string[] = [
  '.........................CCCCCC.',
  '.........................CCCCCC.',
  '............................CC..',
  '...........................CC...',
  '..........................CC....',
  '.........................CCCCCC.',
  '.........................CCCCCC.',
  '....................CCCC........',
  '......................C.........',
  '.....................C..........',
  '....................CCCC........',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
];

const RAIN: readonly string[] = [
  '..............KKKK..............',
  '............KKTTTTKKKK..........',
  '..........KKTTTTTTTTTTK.........',
  '.........KTTTTTTTTTTTTTK........',
  '.........KTTTTTTTTTTTTTK........',
  '..........KKKKKKKKKKKKK.........',
  '................................',
  '.........E.........E............',
  '.........E....E....E............',
  '..E...........E.......E.........',
  '..E...................E......E..',
  '.............................E..',
  '................................',
  '................................',
  '....E...........................',
  '....E...........................',
  '...........................E....',
  '...........................E....',
  '................................',
  '.E..............................',
  '.E..............................',
  '..............................E.',
  '..............................E.',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
];

/** `rain` 1 (PINNED): the cloud of rows 0 to 5 stays and every drop is 2 pixels lower. */
const lowerDrops = (first: Grid): string[] => {
  const cloud = first.map((line, row) => (row <= 5 ? line : '.'.repeat(32)));
  const drops = opaque(first)
    .filter(({ row }) => row > 5)
    .map((pixel) => ({ ...pixel, row: pixel.row + 2 }))
    // What leaves the zone is not drawn.
    .filter((pixel) => pixel.row < 32 && aboveOrBeside(pixel));
  return paint(cloud, ...drops.map(({ row, column, letter }) => [row, column, letter] as const));
};

/** `zzz` 1 (PINNED): both 1 pixel higher, and the small one, under row 6, also 1 to the left. */
const risenLetters = (first: Grid): string[] =>
  paint(
    blank(),
    ...opaque(first)
      .filter(({ row }) => row > 0)
      .map(({ row, column, letter }) => [row - 1, column - (row > 6 ? 1 : 0), letter] as const),
  );

/** How many separate groups of pixels, touching also by a corner. */
function groups(pixels: readonly Pixel[]): number {
  const left = [...pixels];
  let found = 0;
  while (left.length > 0) {
    const group = [left.pop() as Pixel];
    for (const at of group) {
      for (let next = left.length - 1; next >= 0; next -= 1) {
        const other = left[next] as Pixel;
        if (Math.abs(other.row - at.row) <= 1 && Math.abs(other.column - at.column) <= 1) {
          group.push(...left.splice(next, 1));
        }
      }
    }
    found += 1;
  }
  return found;
}

describe('the layers of story 3.2', () => {
  it('E03-REQ-35, E03-REQ-36: every layer and every sky has its source', () => {
    expect([...layers().keys()].sort()).toEqual(
      [
        ...ART.map(([name]) => name),
        'crack',
        'date-hearts',
        'gift',
        'nest',
        'sky-day',
        'sky-night',
        'sky-rain',
      ].sort(),
    );
  });

  it.each(ART)(
    'E03-REQ-56, E03-REQ-79: `%s` has %i frames of %i ms, the letters %s and stays in its zone',
    (name, frames, ms, letters, inZone) => {
      const found = layer(name);

      expect([found.frames.length, found.ms]).toEqual([frames, ms]);
      expect(lettersOf(found.frames)).toEqual([...letters].sort());
      for (const [at, frame] of found.frames.entries()) {
        expect(opaque(frame).length, `frame ${at} has something drawn`).toBeGreaterThan(0);
        const outside = opaque(frame).filter((pixel) => !inZone(pixel));
        expect(outside, `frame ${at}`).toEqual([]);
      }
    },
  );

  it.each([
    ['blanket', BLANKET],
    ['thermometer', THERMOMETER],
    ['zzz', ZZZ],
    ['rain', RAIN],
  ])('E03-REQ-36, E03-REQ-79: `%s` 0 is the map of DESIGN.md, letter by letter', (name, map) => {
    expect(layer(name).frames[0]).toEqual(map);
  });

  it('E03-REQ-36: `rain` 1 is the same cloud with every drop 2 pixels lower', () => {
    expect(layer('rain').frames[1]).toEqual(lowerDrops(RAIN));
  });

  it('E03-REQ-36: `zzz` 1 is both letters higher, and the small one to the left', () => {
    expect(layer('zzz').frames[1]).toEqual(risenLetters(ZZZ));
  });

  it('E03-REQ-35: `sky-rain` is `M`, without sun, over the ground `L` of rows 29 to 31', () => {
    const { ms, frames } = layer('sky-rain');

    expect([frames.length, ms]).toEqual([1, 200]);
    expect(frames[0]).toEqual(blank().map((_, row) => (row >= 29 ? 'L' : 'M').repeat(32)));
  });

  it('E03-REQ-35: `sky-night` is `N` over `F`, with one moon `C` at the top left', () => {
    const { ms, frames } = layer('sky-night');

    expect([frames.length, ms]).toEqual([1, 200]);
    const moon = opaque(frames[0] as Grid).filter(({ letter }) => letter === 'C');
    expect(moon.length).toBeGreaterThan(0);
    expect(
      moon.filter(({ row, column }) => !(between(row, 1, 8) && between(column, 1, 8))),
    ).toEqual([]);
    expect(groups(moon), 'one moon').toBe(1);
    expect((frames[0] as Grid).map((line) => line.replaceAll('C', 'N'))).toEqual(
      blank().map((_, row) => (row >= 29 ? 'F' : 'N').repeat(32)),
    );
  });
});

/** The heart is drawn in DESIGN.md, in the frame 0 that it had. Where each one is: R195. */
const DRAWN_HEART =
  /\*\*`date-hearts`, fotograma 0\*\*\n\n```text\n([\s\S]*?)\n```/
    .exec(read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md'))?.[1]
    ?.split('\n') ?? [];

/**
 * The frames of `date-hearts` (R195): the heart of DESIGN.md, moved, by its first row and column. The
 * one of the middle comes first, at rows 3 to 8, and makes room as the others come under it.
 */
const dateHearts = (): string[][] => {
  const heartAt = (top: number, left: number) =>
    opaque(DRAWN_HEART).map(
      ({ row, column, letter }) => [row - 5 + top, column - 12 + left, letter] as const,
    );
  const [left, right] = [heartAt(6, 10), heartAt(6, 18)];
  return [
    heartAt(3, 14),
    [...heartAt(1, 14), ...left],
    [...heartAt(1, 14), ...left, ...right],
    [...heartAt(0, 14), ...left, ...right],
  ].map((pixels) => paint(blank(), ...pixels));
};

describe('the layer of story 7.1', () => {
  it('E07-REQ-31 (control): the drawing of DESIGN.md is one heart of 7×6', () => {
    const pixels = opaque(DRAWN_HEART);
    const rows = pixels.map(({ row }) => row);
    const columns = pixels.map(({ column }) => column);

    expect([Math.min(...rows), Math.max(...rows)]).toEqual([5, 10]);
    expect([Math.min(...columns), Math.max(...columns)]).toEqual([12, 18]);
  });

  it('E07-REQ-31: `date-hearts` has 4 frames of 400 ms, with `K`, `H` and `C`, on rows 0 to 11', () => {
    const { ms, frames } = layer('date-hearts');

    expect([frames.length, ms]).toEqual([4, 400]);
    expect(lettersOf(frames)).toEqual(['C', 'H', 'K']);
    for (const [at, frame] of frames.entries()) {
      expect(
        opaque(frame).filter(({ row }) => row > 11),
        `frame ${at}`,
      ).toEqual([]);
    }
  });

  it('E07-REQ-31, R195: its frames are the heart of DESIGN.md, one more each time up to three', () => {
    expect(layer('date-hearts').frames).toEqual(dateHearts());
    const shines = layer('date-hearts').frames.map(
      (frame) => opaque(frame).filter(({ letter }) => letter === 'C').length,
    );
    expect(shines, 'one shine for each heart').toEqual([1, 2, 3, 3]);
  });

  it.each([
    ['sky-day', 'Y'],
    ['sky-night', 'C'],
    ['sky-rain', undefined],
  ])('E07-REQ-31, R195: no heart covers nor touches the sun or the moon of `%s`', (sky, letter) => {
    const lit = opaque(layer(sky).frames[0] as Grid).filter((pixel) => pixel.letter === letter);
    expect(lit.length > 0).toBe(letter !== undefined);

    for (const [at, frame] of layer('date-hearts').frames.entries()) {
      const near = opaque(frame).filter((heart) =>
        lit.some(
          ({ row, column }) =>
            Math.abs(row - heart.row) <= 1 && Math.abs(column - heart.column) <= 1,
        ),
      );
      expect(near, `frame ${at}`).toEqual([]);
    }
  });

  // PINNED: a new row goes after the others, which stay where they are.
  it('E07-REQ-31: it has row 11 of `layers.png`, the last one, and of the manifest', async () => {
    const sheet = decodePng(readFileSync(path.join(WEB, 'public/sprites/layers.png')));
    const file = pathToFileURL(path.join(WEB, 'src/scene/manifest.ts')).href;
    const { manifest } = (await import(/* @vite-ignore */ file)) as {
      manifest: { layers: { rows: Record<string, unknown> } };
    };

    expect(manifest.layers.rows['date-hearts']).toEqual({ row: 11, frames: 4, msPerFrame: 400 });
    expect([0, 1, 2, 3].map((column) => cell(sheet.grid, 11, column))).toEqual(dateHearts());
  });
});

describe('no flashing and no frame twice', () => {
  it('E03-REQ-53: no pixel of a layer turns on more than 3 times a second, counting its loop', () => {
    const fast: string[] = [];
    for (const [name, { ms, frames }] of layers()) {
      const seconds = (frames.length * ms) / 1000;
      for (let row = 0; row < 32; row += 1) {
        for (let column = 0; column < 32; column += 1) {
          const lit = frames.map((frame) => frame[row]?.[column] !== '.');
          // The one before the first frame is the last: it loops.
          const turns = lit.filter((on, at) => on && !lit.at(at - 1)).length;
          if (turns / seconds > 3) fast.push(`${name} ${row},${column}: ${turns} in ${seconds} s`);
        }
      }
    }
    expect(fast).toEqual([]);
  });

  it('E03-REQ-53, E03-REQ-79: no two frames of a layer are the same', () => {
    for (const [name, { frames }] of layers()) {
      const different = new Set(frames.map((frame) => frame.join('\n')));
      expect(different.size, name).toBe(frames.length);
    }
  });
});

describe('what is generated', () => {
  const png = (name: string) => decodePng(readFileSync(path.join(WEB, 'public/sprites', name)));

  it('E03-REQ-35, E03-REQ-36: the sheets keep their size and files, and no row is empty', () => {
    const sheet = png('layers.png');
    const skies = png('scenes.png');

    expect([sheet.width, sheet.height]).toEqual([128, 384]);
    expect([skies.width, skies.height]).toEqual([96, 32]);
    expect(readdirSync(path.join(WEB, 'public/sprites'))).toHaveLength(54);
    const rows = Array.from({ length: 12 }, (_, row) =>
      opaque(sheet.grid.slice(row * 32, row * 32 + 32)).length > 0 ? 'drawn' : 'empty',
    );
    expect(rows.filter((row) => row === 'empty')).toHaveLength(0);
    for (let column = 0; column < 3; column += 1) {
      const sky = skies.grid.map((line) => line.slice(column * 32, column * 32 + 32));
      expect(opaque(sky), `sky ${column}`).toHaveLength(1024);
    }
  });
});
