/**
 * Story 9.1: the drawing of the app, its four PNG and what the generator does with them (CONTRACTS-9.1.md,
 * R437 to R439). `placed` is a second, independent reading of R437, to compare the generator with.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  APP_ICONS,
  buildArt,
  checkArt,
  encodePng,
  type Grid,
  loadSources,
  scaleIcon,
  writeArt,
} from '../../../../web/scripts/art/index.ts';
import { read } from '../../support/repo';
import {
  APP_ICON,
  artDir,
  artFiles,
  decodePng,
  fileOf,
  grammar,
  HEX,
  iconText,
  LEGEND,
  paint,
  pngGrid,
  realWebCopy,
  removeTempDirs,
  WEB,
  webDir,
} from '../art/support';

afterAll(removeTempDirs);

/** R437: file, scale, size and margin. */
const ICONS = [
  ['icon-192.png', 6, 192, 0],
  ['icon-512.png', 16, 512, 0],
  ['icon-maskable-512.png', 12, 512, 64],
  ['apple-touch-icon-180.png', 5, 180, 10],
] as const;
const NAMES = ICONS.map(([name]) => name);
const SOURCE = 'app-icon.art.txt';
const FOLDER = 'public/icons';
const line = (name: string, what: string) => `apps/web/${FOLDER}/${name}: ${what}`;

/** Asks each pixel of the big square which one of the drawing it is of. */
const placed = (grid: Grid, scale: number, size: number, margin: number): string[] =>
  Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const [row, column] = [Math.floor((y - margin) / scale), Math.floor((x - margin) / scale)];
      const letter = grid[row]?.[column] ?? '.';
      return letter === '.' ? 'R' : letter;
    }).join(''),
  );

/** Compares without printing a quarter of a million pixels. */
function expectSame(actual: Grid, wanted: Grid) {
  expect([actual.length, actual[0]?.length]).toEqual([wanted.length, wanted[0]?.length]);
  const row = wanted.findIndex((pixels, at) => pixels !== actual[at]);
  expect(row < 0 ? 'the same' : `differs at row ${row}`).toBe('the same');
}

const drawing = () => loadSources(path.join(WEB, 'art')).icon;
/** The names in order of the alphabet, as `readdirSync` has them on any system. */
const sorted = (names: readonly string[]) => [...names].sort();

describe('`scaleIcon` (R437)', () => {
  const SMALL = ['K.', 'CL'];

  it('E09-REQ-05 (R437): each pixel is a square, and what is empty is `R`', () => {
    expect(scaleIcon(SMALL, 2, 4)).toEqual(['KKRR', 'KKRR', 'CCLL', 'CCLL']);
  });

  it('E09-REQ-05 (R437): in the middle, with the margin of `R` on the four sides', () => {
    expect(scaleIcon(SMALL, 1, 4)).toEqual(['RRRR', 'RKRR', 'RCLR', 'RRRR']);
  });

  it.each([
    ['does not fit', 3, 4],
    ['has half a pixel of margin', 1, 3],
  ])('E09-REQ-05 (R437): throws when it %s', (_, scale, size) => {
    expect(() => scaleIcon(SMALL, scale, size)).toThrow();
  });
});

describe('the four files (R437)', () => {
  it('E09-REQ-05 (R437): `APP_ICONS` has them in order, with their scale and size', () => {
    expect(APP_ICONS.map(({ file, scale, size }) => [file, scale, size])).toEqual(
      ICONS.map(([name, scale, size]) => [`${FOLDER}/${name}`, scale, size]),
    );
  });

  it('E09-REQ-05 (R437, control): each margin is what is left around 32 pixels', () => {
    for (const [name, scale, size, margin] of ICONS) {
      expect(32 * scale + 2 * margin, name).toBe(size);
    }
  });

  it.each(ICONS)(
    'E09-REQ-05 (R437): %s is the drawing ×%i in %i, with a margin of %i',
    (...icon) => {
      const [name, scale, size, margin] = icon;
      const png = decodePng(readFileSync(path.join(WEB, FOLDER, name)));

      expect([png.width, png.height]).toEqual([size, size]);
      expectSame(png.grid, placed(drawing(), scale, size, margin));
      // The letters are places in the palette: these are the colours that they stand for.
      for (const letter of new Set(png.grid.join(''))) {
        const at = LEGEND.indexOf(letter);
        expect(png.palette[at]?.toLowerCase(), letter).toBe(HEX[letter]);
        expect(png.transparency[at] ?? 255, `${letter} is opaque`).toBe(255);
      }
      expect(
        png.grid.some((pixels) => pixels.includes('.')),
        'nothing is transparent',
      ).toBe(false);
    },
  );
});

describe('the drawing (R438)', () => {
  const designed = () => {
    const design = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
    const map = /\*\*`app-icon`\*\*\n+```text\n([\s\S]*?)\n```/.exec(design)?.[1];
    if (!map) throw new Error('DESIGN.md has no `app-icon`');
    return map.split('\n');
  };

  it('E09-REQ-02, E09-REQ-04 (R438): is the map of DESIGN.md, letter by letter', () => {
    expect(drawing()).toEqual(designed());
    expect(read(`apps/web/art/${SOURCE}`)).toMatch(/^# art v1 icon\n/);
  });

  it('E09-REQ-02 (R438): 32×32, with `K C L F G B` and nothing else', () => {
    const grid = drawing();

    expect(grid.map((row) => row.length)).toEqual(Array(32).fill(32));
    expect([...new Set(grid.join(''))].sort()).toEqual(['.', 'B', 'C', 'F', 'G', 'K', 'L']);
  });

  it('E09-REQ-04 (R438): fits in the circle of 17 around (16, 16), and touches it', () => {
    const corners = drawing().flatMap((row, y) =>
      [...row].flatMap((letter, x) =>
        letter === '.'
          ? []
          : [x, x + 1].flatMap((left) =>
              [y, y + 1].map((top) => (left - 16) ** 2 + (top - 16) ** 2),
            ),
      ),
    );

    // Squared, so that the one that touches it does so exactly.
    expect(Math.max(...corners)).toBe(17 ** 2);
  });

  const broken: readonly (readonly [string, string | undefined])[] = [
    ['no file', undefined],
    ['a row too few', iconText(APP_ICON.slice(1))],
    ['a column too many', iconText(APP_ICON.map((row) => `${row}.`))],
    ['a letter out of the legend', iconText(paint(APP_ICON, [16, 16, 'Z']))],
  ];
  const broke = (text: string | undefined) => {
    const { [SOURCE]: _, ...others } = artFiles();
    return text === undefined ? others : { ...others, [SOURCE]: text };
  };

  it.each(broken)(
    'E09-REQ-05 (R438): with %s, an error of rule 1 that names the file',
    (_, text) => {
      const problems = grammar(broke(text));

      expect(problems.length).toBeGreaterThan(0);
      for (const { file, rule } of problems) expect([file, rule]).toEqual([fileOf(SOURCE), 1]);
    },
  );

  it.each(broken)('E09-REQ-07 (R438): with %s, `art:check` ends with 1 and names it', (_, text) => {
    const web = realWebCopy();
    for (const name of ['scripts', 'package.json']) {
      cpSync(path.join(WEB, name), path.join(web, name), { recursive: true });
    }
    const file = path.join(web, 'art', SOURCE);
    if (text === undefined) rmSync(file);
    else writeFileSync(file, text);

    const run = spawnSync(process.execPath, ['apps/web/scripts/build-art.ts', '--check'], {
      cwd: path.resolve(web, '../..'),
      encoding: 'utf8',
    });

    expect(run.status).toBe(1);
    expect(run.stdout + run.stderr).toContain(SOURCE);
  });
});

describe('the generator (R439)', () => {
  const iconsOf = (built: ReadonlyMap<string, string | Uint8Array>) =>
    [...built].filter(([name]) => name.startsWith(`${FOLDER}/`));
  const inFolder = (web: string) => sorted(readdirSync(path.join(web, FOLDER)));

  it('E09-REQ-05 (R439): `buildArt` gives the four, by their path, from the source', () => {
    const built = new Map(iconsOf(buildArt(artDir())));

    expect(sorted([...built.keys()])).toEqual(sorted(NAMES.map((name) => `${FOLDER}/${name}`)));
    for (const [name, scale, size, margin] of ICONS) {
      expectSame(pngGrid(built.get(`${FOLDER}/${name}`)), placed(APP_ICON, scale, size, margin));
    }
  });

  it('E09-REQ-06 (R439): twice the same bytes', () => {
    const [first, second] = [iconsOf(buildArt(artDir())), iconsOf(buildArt(artDir()))];

    expect(first).toHaveLength(4);
    for (const [at, [name, bytes]] of first.entries()) {
      expect(second[at]?.[0]).toBe(name);
      expect(Buffer.from(bytes as Uint8Array).equals(second[at]?.[1] as Uint8Array), name).toBe(
        true,
      );
    }
  });

  it('E09-REQ-05 (R439): `writeArt` creates the folder, and a second time writes nothing', () => {
    const web = webDir();
    expect(existsSync(path.join(web, FOLDER)), 'control').toBe(false);

    const written = writeArt(web).filter((file) => file.includes('/icons/'));

    expect(sorted(written.map((file) => path.basename(file)))).toEqual(sorted(NAMES));
    expect(inFolder(web)).toEqual(sorted(NAMES));
    const times = () => NAMES.map((name) => statSync(path.join(web, FOLDER, name)).mtimeMs);
    const before = times();
    expect(writeArt(web)).toEqual([]);
    expect(times()).toEqual(before);
    expect(checkArt(web)).toEqual([]);
  });

  it.each(NAMES)('E09-REQ-07 (R439): %s missing is named, and written again', (name) => {
    const web = realWebCopy();
    const original = readFileSync(path.join(web, FOLDER, name));
    rmSync(path.join(web, FOLDER, name));

    expect(checkArt(web)).toEqual([line(name, 'is missing')]);
    expect(existsSync(path.join(web, FOLDER, name)), 'the check does not write').toBe(false);
    expect(writeArt(web).map((file) => path.basename(file))).toEqual([name]);
    expect(pngGrid(readFileSync(path.join(web, FOLDER, name)))).toEqual(pngGrid(original));
    expect(checkArt(web)).toEqual([]);
  });

  it('E09-REQ-07 (R439): without the folder, the four are missing', () => {
    const web = realWebCopy();
    rmSync(path.join(web, FOLDER), { recursive: true });

    expect(sorted(checkArt(web))).toEqual(sorted(NAMES.map((name) => line(name, 'is missing'))));
    writeArt(web);
    expect(inFolder(web)).toEqual(sorted(NAMES));
  });

  it.each(NAMES)('E09-REQ-07 (R439): %s with one pixel changed is named, and put right', (name) => {
    const web = realWebCopy();
    const file = path.join(web, FOLDER, name);
    const grid = pngGrid(readFileSync(file));
    // In the corner, which is `R`.
    writeFileSync(file, encodePng(paint(grid, [0, 0, 'K'])));

    expect(checkArt(web)).toEqual([line(name, 'differs from what is generated')]);
    writeArt(web);
    expectSame(pngGrid(readFileSync(file)), grid);
    expect(checkArt(web)).toEqual([]);
  });

  it('E09-REQ-07 (R439): a change of the source leaves the four out of date', () => {
    const web = realWebCopy();
    writeFileSync(path.join(web, 'art', SOURCE), iconText());

    expect(sorted(checkArt(web))).toEqual(
      sorted(NAMES.map((name) => line(name, 'differs from what is generated'))),
    );
  });

  it('E09-REQ-07 (R439): one too many is named and removed, and the budget of weight does not count it', () => {
    const web = realWebCopy();
    const orphan = path.join(web, FOLDER, 'icon-64.png');
    mkdirSync(path.dirname(orphan), { recursive: true });
    // Over the 4 KiB of a sheet and the 150 KiB of them all.
    writeFileSync(orphan, Buffer.concat([encodePng(['K']), Buffer.alloc(200_000)]));

    expect(checkArt(web)).toEqual([line('icon-64.png', 'is not generated')]);
    writeArt(web);
    expect(inFolder(web)).toEqual(sorted(NAMES));
    expect(checkArt(web)).toEqual([]);
  });
});
