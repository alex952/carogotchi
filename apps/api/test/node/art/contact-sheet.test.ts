/**
 * Story 3.4: «The contact sheet» of CONTRACTS-3.4.md, and the line of the items that story 4.1 adds
 * (CONTRACTS-4.1.md, «Icons»), that of the visit, of story 6.1 (D-E06-44), and that of the Muro, of story
 * 8.1 (E08-REQ-21), and that of installing, of story 9.1 (R440): the sixteen of a visit fill theirs. `expected` is a second, independent reading of
 * «What it shows, and where», to compare the generator with, on invented sources and on those of the
 * repository. The committed sheet is only checked to exist and, since story 5.2, to have the badges:
 * that the rest of it is up to date is not asserted.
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
import { crc32, deflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import {
  ArtSourceError,
  type ArtSources,
  CONTACT_SHEET,
  composeSheet,
  contactSheet,
  type Grid,
  type LayerArt,
  loadSources,
  problemLine,
  validate,
  writeContactSheet,
} from '../../../../web/scripts/art/index.ts';
import { INSTALL_ADD, INSTALL_SHARE } from '../../../../web/src/app/install-icon-maps.ts';
import { GIFT_DOT, ITEM_ICONS, UNKNOWN_ITEM } from '../../../../web/src/app/item-icon-maps.ts';
import { WARNING } from '../../../../web/src/app/notice-icon-maps.ts';
import {
  BADGE_EGG,
  BADGE_REST,
  BADGE_SAD,
  BADGE_SICK,
  BADGE_SLEEP,
} from '../../../../web/src/app/provisional-art.ts';
import { FRIENDSHIP_HEARTS, RARITY_STARS } from '../../../../web/src/app/rarity-icon-maps.ts';
import { TAB_ICONS } from '../../../../web/src/app/tab-icon-maps.ts';
import {
  DATE_ICON,
  EMOTE_ICON,
  EMOTE_ICONS,
  FRIENDSHIP_EGG,
  GIFT_ICON,
  HEART_EMPTY,
  HEART_FULL,
  HELP_ICONS,
  MOON,
} from '../../../../web/src/app/visit-icon-maps.ts';
import { exists, ROOT, read, walk } from '../../support/repo';
import {
  type ArtFiles,
  artDir,
  artFiles,
  blank,
  box,
  CRACK,
  cell,
  decodePng,
  layerText,
  MUSGUIN,
  paint,
  RECIPES,
  ROWS,
  realWebCopy,
  rectangle,
  removeTempDirs,
  SPECIES_FILE,
  silhouette,
  speciesText,
  WEB,
  webDir,
} from './support';
import { DESIGNED_WALL_ICONS, ICON_MAP_FILES } from './wall-maps';

afterAll(removeTempDirs);

/** Some of these encode or decode a sheet of nine million pixels, or run the command. */
const SLOW = 60_000;

const SHEET = 'docs/art/hoja-de-contacto.png';
const SKIES = ['sky-day', 'sky-rain', 'sky-night'] as const;
/** The layers in the order of `layers.png`, with how many frames the invented ones have. */
const LAYERS = {
  rain: 2,
  blanket: 1,
  thermometer: 1,
  zzz: 2,
  bubbles: 2,
  bandage: 1,
  crumbs: 2,
  sparkle: 4,
  crack: 3,
  nest: 1,
  gift: 1,
  'date-hearts': 4,
} as const;

/* ---------- «What it shows, and where» ---------- */

/** The opaque pixels of `drawing`, over `under` from that corner. */
function over(under: Grid, drawing: Grid, top = 0, left = 0): string[] {
  const rows = [...under];
  drawing.forEach((line, r) => {
    const old = rows[top + r] as string;
    const drawn = [...line].map((letter, c) => (letter === '.' ? old[left + c] : letter)).join('');
    rows[top + r] = old.slice(0, left) + drawn + old.slice(left + line.length);
  });
  return rows;
}

function speciesLines(sources: ArtSources, id: string): Grid[][] {
  const [egg, baby, adult] = (['egg', 'baby', 'adult'] as const).map((stage) =>
    composeSheet(sources, id, stage),
  ) as [string[], string[], string[]];
  const grown = (sheet: Grid) =>
    ROWS.flatMap((row, at) => RECIPES[row].map((_, column) => cell(sheet, at, column)));
  return [
    [
      ...[0, 1].flatMap((row) => [0, 1, 2, 3].map((column) => cell(egg, row, column))),
      ...[egg, baby, adult].map((sheet) => silhouette(cell(sheet, 0, 0))),
    ],
    grown(baby),
    grown(adult),
  ];
}

function skyLines(sources: ArtSources, name: string): Grid[][] {
  const sky = sources.layers.get(name)?.frames[0];
  if (!sky) return [];
  const cells = [
    sky,
    ...Object.keys(LAYERS).flatMap((layer) =>
      (sources.layers.get(layer)?.frames ?? []).map((frame) => over(sky, frame)),
    ),
  ];
  return Array.from({ length: Math.ceil(cells.length / 16) }, (_, at) =>
    cells.slice(at * 16, at * 16 + 16),
  );
}

/** In the middle of a cell, whatever its size. */
const centred = (icon: Grid) =>
  over(blank(), icon, (32 - icon.length) / 2, (32 - (icon[0]?.length ?? 0)) / 2);

function expected(
  sources: ArtSources,
  icons: readonly Grid[],
  items: readonly Grid[] = [],
  visit: readonly Grid[] = [],
  wall: readonly Grid[] = [],
  install: readonly Grid[] = [],
): string[] {
  const lines = [
    ...[...sources.species.keys()].sort().flatMap((id) => speciesLines(sources, id)),
    ...SKIES.flatMap((name) => skyLines(sources, name)),
    [
      sources.unknown.egg,
      sources.unknown.baby,
      sources.unknown.adult,
      ...icons.map((icon) => over(blank(), icon, 8, 8)),
    ],
    ...(items.length > 0 ? [items.map(centred)] : []),
    ...(visit.length > 0 ? [visit.map(centred)] : []),
    ...(wall.length > 0 ? [wall.map(centred)] : []),
    ...(install.length > 0 ? [install.map(centred)] : []),
  ];
  let sheet: string[] = Array(2 + 34 * lines.length).fill('P'.repeat(546));
  lines.forEach((cells, line) => {
    cells.forEach((drawing, at) => {
      sheet = over(sheet, drawing, 2 + 34 * line, 2 + 34 * at);
    });
  });
  return sheet;
}

const enlarged = (grid: Grid): string[] =>
  grid.flatMap((line) => {
    const wide = [...line].map((letter) => letter.repeat(4)).join('');
    return [wide, wide, wide, wide];
  });

/** Compares without printing millions of pixels: the size, and then the first pixel at fault. */
function expectGrid(actual: Grid, wanted: Grid) {
  expect([actual.length, actual[0]?.length]).toEqual([wanted.length, wanted[0]?.length]);
  const row = wanted.findIndex((line, at) => line !== actual[at]);
  const column = [...(wanted[row] ?? '')].findIndex((letter, at) => letter !== actual[row]?.[at]);
  expect(row < 0 ? 'the same' : `differs at row ${row}, column ${column}`).toBe('the same');
}

/* ---------- Invented sources ---------- */

/** Five icons that cannot be taken for one another: a frame of `.`, a mark and a number of pixels. */
const ICONS: Grid[] = ['K', 'R', 'S', 'L', 'V'].map((letter, at) =>
  rectangle(rectangle(blank(16, 16), 0, 0, 1, 1, letter), 3, 2, 2, at + 3, letter),
);

/** What the command gives after the three of `unknown`: the tabs, and the badges (D-E05-48). */
const REAL_ICONS: Grid[] = [
  ...Object.values(TAB_ICONS),
  ...[BADGE_SAD, BADGE_SICK, BADGE_SLEEP, BADGE_REST, BADGE_EGG],
];

/**
 * What the command gives for the last line: the nine, the one without a drawing, the dot and the signs
 * of rarity (D-E05-42).
 */
const REAL_ITEMS: Grid[] = [
  ...Object.values(ITEM_ICONS),
  UNKNOWN_ITEM,
  GIFT_DOT,
  ...Object.values(RARITY_STARS),
  FRIENDSHIP_HEARTS,
];
/** Those of a visit, in the order of DESIGN.md: those of E06, those of a date and that of its egg (7.2). */
const REAL_VISIT: Grid[] = [
  ...Object.values(HELP_ICONS),
  GIFT_ICON,
  EMOTE_ICON,
  MOON,
  ...Object.values(EMOTE_ICONS),
  HEART_FULL,
  HEART_EMPTY,
  DATE_ICON,
  FRIENDSHIP_EGG,
];
/** The five of the Muro, in the order of DESIGN.md, from where they are read (story 8.1). */
const REAL_WALL: Grid[] = [...DESIGNED_WALL_ICONS.values()];

/** The one of the app on its coral, the two of the steps of iOS (story 9.1, R440) and the warning (R543). */
const realInstall = (sources: ArtSources): Grid[] => [
  sources.icon.map((row) => row.replaceAll('.', 'R')),
  INSTALL_SHARE,
  INSTALL_ADD,
  WARNING,
];

/** With the line of the Muro, which the web track adds after that of a visit (CONTRACTS-8.1.md). */
const sheetWithWall = contactSheet as (
  sources: ArtSources,
  ...lines: readonly (readonly Grid[])[]
) => ReturnType<typeof contactSheet>;

/** Items of the two sizes that there are, told apart by their marks. */
const ITEMS: Grid[] = [
  ...ICONS.slice(0, 3).map((icon) => paint(icon, [15, 15, 'E'])),
  rectangle(blank(8, 8), 0, 0, 2, 5, 'R'),
];

/** Three Species that pass every rule, the twelve layers and the three skies, all told apart. */
function inventedFiles(): ArtFiles {
  const marked = (column: number) => paint(MUSGUIN.egg, [15, column, 'H']);
  return {
    ...artFiles({
      zarza: { egg: marked(12), baby: { body: box(18, 12) }, adult: { body: box(24, 18) } },
      musguin: MUSGUIN,
      abeto: { egg: marked(19), baby: { body: box(16, 14) }, adult: { body: box(20, 20) } },
    }),
    ...Object.fromEntries(
      Object.entries(LAYERS).map(([name, count], row) => [
        `layers/${name}.art.txt`,
        layerText(
          200,
          // `crack` goes over the egg in `hatch`, so it has to stay inside its contour.
          name === 'crack'
            ? CRACK
            : Array.from({ length: count }, (_, frame) =>
                rectangle(blank(), row, frame * 3, 2, frame + 1, 'E'),
              ),
        ),
      ]),
    ),
    'layers/sky-rain.art.txt': layerText(200, [rectangle(blank(), 0, 0, 32, 32, 'M')]),
    'layers/sky-night.art.txt': layerText(200, [rectangle(blank(), 0, 0, 32, 32, 'N')]),
  };
}

const invented = (): ArtSources => loadSources(artDir(inventedFiles()));

/** The same sources without those layers or skies. */
const without = (sources: ArtSources, ...names: string[]): ArtSources => ({
  ...sources,
  layers: new Map<string, LayerArt>([...sources.layers].filter(([name]) => !names.includes(name))),
});

/* ---------- Folders ---------- */

const rootOf = (web: string) => path.resolve(web, '../..');
const sheetOf = (web: string) => path.join(rootOf(web), SHEET);
const written = (web: string) => statSync(sheetOf(web), { bigint: true }).mtimeNs;

/** Every file under `dir`, with its bytes and its time of writing, but not those of `docs/`. */
function snapshot(dir: string) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !path.relative(dir, file).startsWith(`docs${path.sep}`))
    .sort()
    .map((file) => ({
      file,
      bytes: readFileSync(file),
      written: statSync(file, { bigint: true }).mtimeNs,
    }));
}

/** The sheet of a folder compressed again: the same pixels in other bytes. */
function recompress(web: string) {
  const png = decodePng(readFileSync(sheetOf(web)));
  const chunk = (type: string, body: Buffer) => {
    const covered = Buffer.concat([Buffer.from(type, 'latin1'), body]);
    const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(body.length);
    sum.writeUInt32BE(crc32(covered));
    return Buffer.concat([length, covered, sum]);
  };
  const chunks = png.chunks.map(({ type, body }) =>
    chunk(type, type === 'IDAT' ? deflateSync(png.raw, { level: 1 }) : body),
  );
  writeFileSync(sheetOf(web), Buffer.concat([Buffer.from(png.signature, 'hex'), ...chunks]));
}

function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

/* ---------- Tests ---------- */

describe('the layout, at ×1', () => {
  it('E03-REQ-72: the path of the sheet', () => {
    expect(CONTACT_SHEET).toBe(SHEET);
  });

  it('E03-REQ-72: with all the art, 31 lines of cells on `P`, 546×1056, in their order', () => {
    const sources = invented();
    expect(validate(sources), 'control').toEqual([]);

    const sheet = contactSheet(sources, ICONS);

    expect([sheet[0]?.length, sheet.length]).toEqual([546, 2 + 34 * (3 * 3 + 6 + 1)]);
    expectGrid(sheet, expected(sources, ICONS));
    expect(sheet.some((line) => line.includes('.'))).toBe(false);
  });

  it('E03-REQ-72: the order is that of the ids and of `layers.png`, not that of the maps', () => {
    const sources = invented();
    const reversed: ArtSources = {
      ...sources,
      species: new Map([...sources.species].reverse()),
      layers: new Map([...sources.layers].reverse()),
    };

    expectGrid(contactSheet(reversed, ICONS), expected(sources, ICONS));
  });

  it.each([
    ['some layers', ['blanket', 'sparkle', 'crack', 'gift']],
    ['every layer, so each sky is alone', Object.keys(LAYERS)],
    ['a sky, which has no line', ['sky-rain']],
    ['every sky', [...SKIES]],
  ])('E03-REQ-72: what has no source takes no cell: without %s', (_, names) => {
    const sources = without(invented(), ...names);

    expectGrid(contactSheet(sources, ICONS), expected(sources, ICONS));
  });

  it('E03-REQ-72: the icons are those given, each 8 px from the sides of its cell', () => {
    const sources = invented();
    const two = ICONS.slice(3);

    expectGrid(contactSheet(sources, two), expected(sources, two));
  });

  it('E04-REQ-27: the items have a line of their own at the end, each in the middle of its cell', () => {
    const sources = invented();

    const sheet = contactSheet(sources, ICONS, ITEMS);

    expect([sheet[0]?.length, sheet.length]).toEqual([546, 2 + 34 * (3 * 3 + 6 + 2)]);
    expectGrid(sheet, expected(sources, ICONS, ITEMS));
    // What was there before does not move.
    const before = contactSheet(sources, ICONS);
    expectGrid(sheet.slice(0, before.length), before);
  });

  it('E06-REQ-86, D-E06-44: the icons of a visit have the last line, after that of the items', () => {
    const sources = invented();

    const sheet = contactSheet(sources, ICONS, ITEMS, ITEMS.slice(1));

    expectGrid(sheet, expected(sources, ICONS, ITEMS, ITEMS.slice(1)));
    const before = contactSheet(sources, ICONS, ITEMS);
    expect(sheet.length).toBe(before.length + 34);
    expect(sheet.slice(0, before.length)).toEqual(before);
  });

  it('E04-REQ-27: without items there is no line for them', () => {
    const sources = invented();

    expectGrid(contactSheet(sources, ICONS, []), expected(sources, ICONS));
  });

  it('E08-REQ-21: the icons of the Muro have the last line, after that of a visit', () => {
    const sources = invented();
    const wall = ITEMS.slice(0, 2);

    const sheet = sheetWithWall(sources, ICONS, ITEMS, ITEMS.slice(1), wall);

    const before = contactSheet(sources, ICONS, ITEMS, ITEMS.slice(1));
    expect(sheet.length).toBe(before.length + 34);
    expect(sheet.slice(0, before.length)).toEqual(before);
    expectGrid(sheet, expected(sources, ICONS, ITEMS, ITEMS.slice(1), wall));
  });

  it('E09-REQ-13 (R440): those of installing have the last line, after that of the Muro', () => {
    const sources = invented();
    const [wall, install] = [ITEMS.slice(0, 2), realInstall(sources)];

    const sheet = sheetWithWall(sources, ICONS, ITEMS, ITEMS.slice(1), wall, install);

    const before = sheetWithWall(sources, ICONS, ITEMS, ITEMS.slice(1), wall);
    expect(sheet.length).toBe(before.length + 34);
    expect(sheet.slice(0, before.length)).toEqual(before);
    expectGrid(sheet, expected(sources, ICONS, ITEMS, ITEMS.slice(1), wall, install));
  });

  it('E03-REQ-72, E04-REQ-27, E08-REQ-21, E09-REQ-13: with the art of the repository', () => {
    const sources = loadSources(path.join(WEB, 'art'));

    expectGrid(
      sheetWithWall(sources, REAL_ICONS, REAL_ITEMS, REAL_VISIT, REAL_WALL, realInstall(sources)),
      expected(sources, REAL_ICONS, REAL_ITEMS, REAL_VISIT, REAL_WALL, realInstall(sources)),
    );
  });
});

describe('`writeContactSheet`', () => {
  it(
    'E03-REQ-72: writes the sheet ×4 as a PNG in `docs/art/`, with the folder, and nothing else',
    () => {
      const web = webDir(inventedFiles());
      const before = snapshot(rootOf(web));
      expect(existsSync(path.join(rootOf(web), 'docs')), 'control').toBe(false);

      expect(writeContactSheet(web, ICONS)).toEqual([SHEET]);

      const png = decodePng(readFileSync(sheetOf(web)));
      expect([png.width, png.height]).toEqual([2184, 4 * (2 + 34 * 16)]);
      expect([png.bitDepth, png.colourType, png.filters]).toEqual([8, 3, [0]]);
      expect(new Set(png.chunks.map(({ type }) => type))).toEqual(
        new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']),
      );
      expectGrid(png.grid, enlarged(expected(invented(), ICONS)));
      expect(snapshot(rootOf(web))).toEqual(before);
    },
    SLOW,
  );

  it(
    'E04-REQ-27: writes the line of the items, and writes it again when one of them changes',
    () => {
      const web = webDir(inventedFiles());
      expect(writeContactSheet(web, ICONS, ITEMS)).toEqual([SHEET]);
      const png = decodePng(readFileSync(sheetOf(web)));
      expect([png.width, png.height]).toEqual([2184, 4 * (2 + 34 * 17)]);
      expectGrid(png.grid, enlarged(expected(invented(), ICONS, ITEMS)));
      expect(writeContactSheet(web, ICONS, ITEMS)).toEqual([]);

      expect(writeContactSheet(web, ICONS, ITEMS.slice(1))).toEqual([SHEET]);
    },
    SLOW,
  );

  it(
    'E03-REQ-72: a second time writes nothing, also with the pixels compressed otherwise',
    () => {
      const web = webDir(inventedFiles());
      writeContactSheet(web, ICONS);
      const [bytes, time] = [readFileSync(sheetOf(web)), written(web)];

      expect(writeContactSheet(web, ICONS)).toEqual([]);
      expect([readFileSync(sheetOf(web)), written(web)]).toEqual([bytes, time]);

      recompress(web);
      const other = readFileSync(sheetOf(web));
      expect(other.equals(bytes), 'control: other bytes').toBe(false);
      expect(writeContactSheet(web, ICONS)).toEqual([]);
      expect(readFileSync(sheetOf(web)).equals(other)).toBe(true);
    },
    SLOW,
  );

  it(
    'E03-REQ-72: writes it again when a drawing changes',
    () => {
      const web = webDir(inventedFiles());
      writeContactSheet(web, ICONS);
      const changed = [paint(ICONS[0] as Grid, [15, 15, 'R']), ...ICONS.slice(1)];

      expect(writeContactSheet(web, changed)).toEqual([SHEET]);
      expectGrid(
        decodePng(readFileSync(sheetOf(web))).grid,
        enlarged(expected(invented(), changed)),
      );
    },
    SLOW,
  );

  it(
    'E03-REQ-72: neither reads nor needs `public/sprites/` or `manifest.ts`',
    () => {
      const web = webDir(inventedFiles());
      rmSync(path.join(web, 'public'), { recursive: true });
      rmSync(path.join(web, 'src'), { recursive: true });

      expect(writeContactSheet(web, ICONS)).toEqual([SHEET]);
      expect(existsSync(path.join(web, 'public'))).toBe(false);
      expect(existsSync(path.join(web, 'src'))).toBe(false);
    },
    SLOW,
  );

  it.each([
    ['of the grammar', speciesText({ ...MUSGUIN, egg: MUSGUIN.egg.slice(1) })],
    [
      'of the outline',
      speciesText({ ...MUSGUIN, baby: { body: paint(box(16, 16), [13, 10, 'L']) } }),
    ],
    [
      'of two equal silhouettes',
      // Musguín takes the bodies of another Species.
      speciesText({ ...MUSGUIN, baby: { body: box(16, 14) }, adult: { body: box(20, 20) } }),
    ],
  ])(
    'E03-REQ-72: with a broken rule %s it throws, and writes nothing',
    (_, text) => {
      const web = webDir(inventedFiles());
      writeContactSheet(web, ICONS);
      const [bytes, time] = [readFileSync(sheetOf(web)), written(web)];
      writeFileSync(path.join(web, 'art', SPECIES_FILE), text);
      const fresh = webDir({ ...inventedFiles(), [SPECIES_FILE]: text });

      expect(thrown(() => writeContactSheet(web, ICONS))).toBeInstanceOf(ArtSourceError);
      expect(thrown(() => writeContactSheet(fresh, ICONS))).toBeInstanceOf(ArtSourceError);

      expect([readFileSync(sheetOf(web)), written(web)]).toEqual([bytes, time]);
      expect(existsSync(path.join(rootOf(fresh), 'docs'))).toBe(false);
    },
    SLOW,
  );
});

describe('the command', () => {
  /** `pnpm art:sheet`, `art:check` or `art:build` as the root script runs it. */
  const run = (root: string, ...flags: string[]) => {
    const done = spawnSync(process.execPath, ['apps/web/scripts/build-art.ts', ...flags], {
      cwd: root,
      encoding: 'utf8',
    });
    return { status: done.status, output: done.stdout + done.stderr };
  };

  /** Data without imports, which plain Node loads. */
  const ICON_MAPS = [
    ...ICON_MAP_FILES.map((file) => path.relative('apps/web', file)),
    'src/app/provisional-art.ts',
  ];

  /** A copy of what the commands read, with the maps of the icons only if asked for. */
  function repositoryCopy({ icons = true } = {}) {
    const web = realWebCopy();
    const names = ['scripts', 'package.json', ...(icons ? ICON_MAPS : [])];
    for (const name of names) {
      mkdirSync(path.dirname(path.join(web, name)), { recursive: true });
      cpSync(path.join(WEB, name), path.join(web, name), { recursive: true });
    }
    return { web, root: rootOf(web) };
  }

  it('E03-REQ-72: the root script is `art:sheet`, with `--sheet`', () => {
    const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> };

    expect(scripts['art:sheet']).toBe('node apps/web/scripts/build-art.ts --sheet');
  });

  it(
    'E03-REQ-72, E04-REQ-27, E09-REQ-13 (R440): `--sheet` writes the sheet of the art and of every icon, and only that, once',
    () => {
      const { web, root } = repositoryCopy();
      // The sheet does not read what is generated: without these it is the same.
      rmSync(path.join(web, 'src/scene'), { recursive: true });
      rmSync(path.join(web, 'public'), { recursive: true });
      const before = snapshot(root);

      const first = run(root, '--sheet');

      expect(first.status, first.output).toBe(0);
      expect(existsSync(sheetOf(web)), SHEET).toBe(true);
      const sources = loadSources(path.join(web, 'art'));
      expectGrid(
        decodePng(readFileSync(sheetOf(web))).grid,
        enlarged(
          expected(sources, REAL_ICONS, REAL_ITEMS, REAL_VISIT, REAL_WALL, realInstall(sources)),
        ),
      );
      expect(snapshot(root)).toEqual(before);

      const time = written(web);
      const second = run(root, '--sheet');
      expect(second.status, second.output).toBe(0);
      expect(written(web)).toBe(time);
    },
    SLOW,
  );

  it(
    'E03-REQ-72: `--sheet` with a broken rule prints its lines, ends with 1 and writes nothing',
    () => {
      const { web, root } = repositoryCopy();
      const file = path.join(web, 'art', SPECIES_FILE);
      // A pixel alone at the top left is not outlined.
      const lines = readFileSync(file, 'utf8').split('\n');
      const top = lines.indexOf('[egg]') + 1;
      lines[top] = `.....L${(lines[top] as string).slice(6)}`;
      writeFileSync(file, lines.join('\n'));
      const problems = validate(loadSources(path.join(web, 'art'))).map(problemLine);
      expect(problems.length, 'control').toBeGreaterThan(0);

      const broken = run(root, '--sheet');

      expect(broken.status, broken.output).toBe(1);
      for (const line of problems) expect(broken.output).toContain(line);
      expect(existsSync(path.join(root, 'docs'))).toBe(false);
    },
    SLOW,
  );

  it(
    'E03-REQ-73: `art:check` and `art:build` need neither the maps of the icons nor the sheet',
    () => {
      const { web, root } = repositoryCopy({ icons: false });

      for (const flags of [['--check'], []]) {
        const done = run(root, ...flags);
        expect(done.status, done.output).toBe(0);
      }
      expect(existsSync(path.join(web, 'src/app'))).toBe(false);
      expect(existsSync(path.join(root, 'docs'))).toBe(false);
    },
    SLOW,
  );

  it(
    'E03-REQ-73: `art:check` neither compares nor touches the sheet: it is not a gate',
    () => {
      const { web, root } = repositoryCopy({ icons: false });
      mkdirSync(path.dirname(sheetOf(web)), { recursive: true });
      writeFileSync(sheetOf(web), 'not the sheet of these sources');
      const time = written(web);

      const done = run(root, '--check');

      expect(done.status, done.output).toBe(0);
      expect([readFileSync(sheetOf(web), 'utf8'), written(web)]).toEqual([
        'not the sheet of these sources',
        time,
      ]);
    },
    SLOW,
  );
});

describe('the sheet of the repository', () => {
  const wholeSheet = () => {
    const sources = loadSources(path.join(WEB, 'art'));
    return expected(sources, REAL_ICONS, REAL_ITEMS, REAL_VISIT, REAL_WALL, realInstall(sources));
  };

  it('E03-REQ-73: nothing of `apps/web/public`, `apps/web/src` or `index.html` names it', () => {
    const published = [...walk('apps/web/public'), ...walk('apps/web/src'), 'apps/web/index.html'];

    expect(published.filter((file) => file.includes('contacto'))).toEqual([]);
    expect(published.filter((file) => read(file).includes('hoja-de-contacto'))).toEqual([]);
  });

  it('D-E05-48: is up to date with the five badges, which are all different', () => {
    const badges = REAL_ICONS.slice(Object.keys(TAB_ICONS).length);
    expect(new Set(badges.map((badge) => badge.join('\n'))).size).toBe(5);
    const { grid } = decodePng(readFileSync(path.join(ROOT, SHEET)));
    const wanted = wholeSheet();

    // The line of the icons is the fifth from the end.
    const from = wanted.length - 5 * 34 - 2;
    expectGrid(grid.slice(4 * from, 4 * (from + 34)), enlarged(wanted.slice(from, from + 34)));
  });

  it('D-E06-44, E07-REQ-31, E07-REQ-48: is up to date with the sixteen icons of a visit, which are all different', () => {
    expect(REAL_VISIT.at(-1)?.join(''), 'the egg is drawn').toContain('K');
    expect(new Set(REAL_VISIT.map((icon) => icon.join('\n'))).size).toBe(16);
    const { grid } = decodePng(readFileSync(path.join(ROOT, SHEET)));
    const wanted = wholeSheet();

    const from = wanted.length - 3 * 34 - 2;
    expectGrid(grid.slice(4 * from, 4 * (from + 34)), enlarged(wanted.slice(from, from + 34)));
  });

  it('E08-REQ-21: is up to date with the five icons of the Muro', () => {
    expect(REAL_WALL, 'control').toHaveLength(5);
    const { grid } = decodePng(readFileSync(path.join(ROOT, SHEET)));
    const wanted = wholeSheet();

    const from = wanted.length - 2 * 34 - 2;
    expectGrid(grid.slice(4 * from, 4 * (from + 34)), enlarged(wanted.slice(from, from + 34)));
  });

  it('E09-REQ-13 (R440): is up to date with the three drawings of installing and with the sign of a warning (R543)', () => {
    const { grid } = decodePng(readFileSync(path.join(ROOT, SHEET)));
    const wanted = wholeSheet();

    const from = wanted.length - 34 - 2;
    expectGrid(grid.slice(4 * from, 4 * (from + 34)), enlarged(wanted.slice(from, from + 34)));
  });

  it('E03-REQ-72, E04-REQ-27, E09-REQ-13 (R440): is committed, a PNG of 2184×4768', () => {
    expect(exists(SHEET), SHEET).toBe(true);
    const bytes = readFileSync(path.join(ROOT, SHEET));

    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([2184, 4768]);
  });
});
