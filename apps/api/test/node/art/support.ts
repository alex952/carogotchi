/**
 * Fixtures and references of the tests of the generator (CONTRACTS-3.1.md). The composer here is a
 * second, independent reading of «Frame recipes», to compare the generator with.
 */
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { crc32, inflateSync } from 'node:zlib';
import {
  type Anchor,
  type ArtProblem,
  ArtSourceError,
  type EyesName,
  type Faces,
  type Grid,
  loadSources,
  type MouthName,
  type Recipe,
  type SpeciesStage,
  type Stage,
  validate,
} from '../../../../web/scripts/art/index.ts';
import { ROOT, read } from '../../support/repo';
import { ADULT_MAP, BABY_MAP, EGG_MAP, EYES, MOUTHS } from './musguin';

export const WEB = path.join(ROOT, 'apps/web');

/** The map under that name in DESIGN.md. */
export function designed(name: string): string[] {
  const design = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
  const map = new RegExp(
    `\\*\\*\`${name}\`\\*\\*[^\\n]*\\n+\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``,
  ).exec(design)?.[1];
  if (!map) throw new Error(`DESIGN.md has no «${name}»`);
  return map.split('\n');
}

/* ---------- Grids ---------- */

export const LEGEND = '.KNTMCPRBGYLFSEHV';

export const blank = (width = 32, height = 32): string[] =>
  Array.from({ length: height }, () => '.'.repeat(width));

/** The grid with those pixels, given as `[row, column, letter]`. */
export function paint(grid: Grid, ...pixels: (readonly [number, number, string])[]): string[] {
  const rows = [...grid];
  for (const [row, column, letter] of pixels) {
    const old = rows[row] as string;
    rows[row] = old.slice(0, column) + letter + old.slice(column + 1);
  }
  return rows;
}

export function rectangle(
  grid: Grid,
  row: number,
  column: number,
  height: number,
  width: number,
  letter: string,
): string[] {
  const pixels: [number, number, string][] = [];
  for (let r = row; r < row + height; r += 1) {
    for (let c = column; c < column + width; c += 1) pixels.push([r, c, letter]);
  }
  return paint(grid, ...pixels);
}

/** A body of one colour with its outline, centred and standing on row 28. */
export function box(width: number, height: number, fill = 'L'): string[] {
  const [top, left] = [29 - height, 16 - Math.floor(width / 2)];
  const outlined = rectangle(blank(), top, left, height, width, 'K');
  return rectangle(outlined, top + 1, left + 1, height - 2, width - 2, fill);
}

/** The positions at which two grids differ. */
export const differences = (one: Grid, other: Grid): number =>
  one.reduce(
    (total, row, at) =>
      total + [...row].filter((letter, column) => letter !== other[at]?.[column]).length,
    0,
  );

/** The smallest box with every opaque pixel. */
export function boundingBox(grid: Grid) {
  const rows = grid.flatMap((row, at) => (/[^.]/.test(row) ? [at] : []));
  const columns = [...(grid[0] as string)].flatMap((_, column) =>
    grid.some((row) => row[column] !== '.') ? [column] : [],
  );
  const [top, left] = [rows[0] as number, columns[0] as number];
  return {
    top,
    left,
    bottom: rows.at(-1) as number,
    right: columns.at(-1) as number,
    width: (columns.at(-1) as number) - left + 1,
    height: (rows.at(-1) as number) - top + 1,
  };
}

/* ---------- «Frame recipes» ---------- */

export const FACES: Faces = { eyes: EYES, mouths: MOUTHS };

export const EYES_AT: Anchor = { x: 10, y: 18 };
export const MOUTH_AT: Anchor = { x: 13, y: 22 };

export const stageOf = (body: Grid): SpeciesStage => ({ body, eyes: EYES_AT, mouth: MOUTH_AT });

const recipe = (dy: number, eyes: EyesName, mouth: MouthName, dx: Recipe['dx'] = 0): Recipe => ({
  dy,
  dx,
  eyes,
  mouth,
});

export const ROWS = ['idle', 'eat', 'sleep', 'happy', 'sad', 'ill'] as const;
export type Row = (typeof ROWS)[number];

/** E03-REQ-06: the table «Recetas de fotogramas», the same for every Species. */
export const RECIPES: Record<Row, readonly Recipe[]> = {
  idle: [recipe(0, 'open', 'neutral'), recipe(-1, 'open', 'neutral')],
  eat: [
    recipe(0, 'open', 'open'),
    recipe(0, 'happy', 'neutral'),
    recipe(0, 'open', 'open'),
    recipe(0, 'happy', 'smile'),
  ],
  sleep: [recipe(1, 'closed', 'neutral'), recipe(2, 'closed', 'neutral')],
  happy: [
    recipe(0, 'happy', 'smile'),
    recipe(-2, 'happy', 'smile'),
    recipe(-3, 'happy', 'open'),
    recipe(-1, 'happy', 'smile'),
  ],
  sad: [recipe(1, 'sad', 'frown'), recipe(1, 'blink', 'frown')],
  ill: [recipe(1, 'ill', 'open', -1), recipe(1, 'ill', 'open', 1)],
};

const opaqueOver = (under: Grid, over: Grid, row = 0, column = 0): string[] =>
  paint(
    under,
    ...over.flatMap((line, r) =>
      [...line].flatMap((letter, c) =>
        letter === '.' ? [] : [[row + r, column + c, letter] as const],
      ),
    ),
  );

/** Step 5: in one pass, what touches the outside or the edge of the grid becomes `K`. */
export const outlined = (grid: Grid): string[] =>
  grid.map((line, r) =>
    [...line]
      .map((letter, c) => {
        if (letter === '.' || letter === 'K') return letter;
        const around = [grid[r - 1]?.[c], grid[r + 1]?.[c], line[c - 1], line[c + 1]];
        return around.some((next) => next === undefined || next === '.') ? 'K' : letter;
      })
      .join(''),
  );

const aside = (grid: Grid, dx: number): string[] =>
  grid.map((line) => {
    if (dx === -1) return `${line.slice(1)}.`;
    return dx === 1 ? `.${line.slice(0, -1)}` : line;
  });

export function reference(stage: SpeciesStage, { dy, dx, eyes, mouth }: Recipe): string[] {
  const eyed = opaqueOver(stage.body, FACES.eyes[eyes], stage.eyes.y, stage.eyes.x);
  const faced = opaqueOver(eyed, FACES.mouths[mouth], stage.mouth.y, stage.mouth.x);
  const moved = faced.map((line, r) => {
    const empty = '.'.repeat(32);
    if (dy > 0) {
      if (r >= 27) return line;
      return r < dy ? empty : (faced[r - dy] as string);
    }
    return faced[r - dy] ?? empty;
  });
  return outlined(aside(moved, dx));
}

/** E03-REQ-05, `wobble`: the upper half of the oval, rows 9 to 18, leans by one pixel. */
export const leaning = (egg: Grid, dx: -1 | 0 | 1): string[] =>
  outlined(egg.map((line, r) => (r >= 9 && r <= 18 ? (aside([line], dx)[0] as string) : line)));

/** E03-REQ-05, `hatch` 3 as CONTRACTS-3.1.md pins it. */
export function hatched(egg: Grid, baby: SpeciesStage): string[] {
  const idle = reference(baby, RECIPES.idle[0] as Recipe);
  const raised = idle.map((_, r) => idle[r + 6] ?? '.'.repeat(32));
  const front = egg.map((line, r) => {
    if (r < 19 || r > 28) return '.'.repeat(32);
    return r === 19 ? line.replace(/[^.]/g, 'K') : line;
  });
  return outlined(opaqueOver(raised, front));
}

export const cracked = (egg: Grid, crack: Grid): string[] => opaqueOver(egg, crack);

export const silhouette = (grid: Grid): string[] => grid.map((line) => line.replace(/[^.]/g, 'K'));

/** The 4 columns of a row of a sheet; what has no frame is transparent. */
export function cell(sheet: Grid, row: number, column: number): string[] {
  return sheet
    .slice(row * 32, row * 32 + 32)
    .map((line) => line.slice(column * 32, column * 32 + 32));
}

/* ---------- Art folders ---------- */

export interface StageFixture {
  readonly body: Grid;
  readonly eyes?: Anchor;
  readonly mouth?: Anchor;
}

export interface SpeciesFixture {
  readonly egg: Grid;
  readonly baby: StageFixture;
  readonly adult: StageFixture;
}

export const MUSGUIN: SpeciesFixture = {
  egg: EGG_MAP,
  baby: { body: BABY_MAP },
  adult: { body: ADULT_MAP },
};

const map = (grid: Grid) => grid.join('\n');

export function speciesText({ egg, baby, adult }: SpeciesFixture): string {
  const grown = (name: string, { body, eyes = EYES_AT, mouth = MOUTH_AT }: StageFixture) =>
    `[${name}]\neyes = ${eyes.x},${eyes.y}\nmouth = ${mouth.x},${mouth.y}\n${map(body)}\n`;
  return `# art v1 species\n\n[egg]\n${map(egg)}\n\n${grown('baby', baby)}\n${grown('adult', adult)}`;
}

export function facesText(faces: Faces = FACES): string {
  const sections = [
    ...Object.entries(faces.eyes).map(([name, grid]) => `[eyes ${name}]\n${map(grid)}\n`),
    ...Object.entries(faces.mouths).map(([name, grid]) => `[mouth ${name}]\n${map(grid)}\n`),
  ];
  return `# art v1 faces\n\n${sections.join('\n')}`;
}

export const layerText = (ms: number, frames: readonly Grid[]): string =>
  `# art v1 layer\nms = ${ms}\n${frames.map((frame, at) => `[${at}]\n${map(frame)}\n`).join('')}`;

/** Sky with a small sun, and the ground on rows 29 to 31. */
export const SKY_DAY = rectangle(
  rectangle(rectangle(blank(), 0, 0, 32, 32, 'S'), 29, 0, 3, 32, 'L'),
  3,
  24,
  4,
  4,
  'Y',
);
/** Three frames inside the contour of the egg of Musguín. */
export const CRACK = [
  rectangle(blank(), 11, 15, 3, 1, 'K'),
  rectangle(blank(), 11, 15, 6, 1, 'K'),
  rectangle(rectangle(blank(), 18, 10, 1, 12, 'K'), 19, 10, 1, 12, 'N'),
];
export const NEST = rectangle(rectangle(blank(), 26, 5, 3, 22, 'G'), 27, 5, 1, 22, 'B');

const unknownMap = (width: number, height: number) =>
  paint(
    box(width, height, 'T').map((line) => line.replaceAll('K', 'T')),
    [29 - height + 3, 16, 'C'],
  );
export const UNKNOWN: Record<Stage, Grid> = {
  egg: unknownMap(16, 20),
  baby: unknownMap(16, 16),
  adult: unknownMap(22, 18),
};

export const unknownText = (): string =>
  `# art v1 unknown\n\n${Object.entries(UNKNOWN)
    .map(([stage, grid]) => `[${stage}]\n${map(grid)}\n`)
    .join('\n')}`;

/** That of the app: an egg that stays well inside the circle of R438. */
export const APP_ICON = box(14, 18, 'C');

export const iconText = (grid: Grid = APP_ICON): string =>
  `# art v1 icon\n\n[icon]\n${map(grid)}\n`;

/** By path under `art/`. */
export type ArtFiles = Record<string, string>;

export const SPECIES_FILE = 'species/musguin.art.txt';

export function artFiles(species: Record<string, SpeciesFixture> = { musguin: MUSGUIN }): ArtFiles {
  return {
    ...Object.fromEntries(
      Object.entries(species).map(([id, art]) => [`species/${id}.art.txt`, speciesText(art)]),
    ),
    'faces.art.txt': facesText(),
    'layers/sky-day.art.txt': layerText(200, [SKY_DAY]),
    'layers/crack.art.txt': layerText(300, CRACK),
    'layers/nest.art.txt': layerText(200, [NEST]),
    'unknown.art.txt': unknownText(),
    'app-icon.art.txt': iconText(),
  };
}

const temporary: string[] = [];

export function tempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pixel-art-'));
  temporary.push(dir);
  return dir;
}

export const removeTempDirs = () => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
};

export function writeFiles(dir: string, files: ArtFiles): string {
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(dir, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return dir;
}

/** A temporary `art/` with those files. */
export const artDir = (files: ArtFiles = artFiles()): string =>
  writeFiles(path.join(tempDir(), 'art'), files);

/** A temporary folder with the layout of `apps/web`, with nothing generated yet. */
export function webDir(files: ArtFiles = artFiles()): string {
  const web = path.join(tempDir(), 'apps/web');
  writeFiles(path.join(web, 'art'), files);
  mkdirSync(path.join(web, 'public/sprites'), { recursive: true });
  mkdirSync(path.join(web, 'src/scene'), { recursive: true });
  return web;
}

/** What `art:check` reads of the real `apps/web`, copied: the files that a test may break. */
export function realWebCopy(): string {
  const web = path.join(tempDir(), 'apps/web');
  for (const name of ['art', 'public/sprites', 'public/icons', 'src/scene/manifest.ts']) {
    cpSync(path.join(WEB, name), path.join(web, name), { recursive: true });
  }
  return web;
}

/* ---------- Problems ---------- */

export const fileOf = (name: string) => `apps/web/art/${name}`;

export type Place = Pick<ArtProblem, 'file' | 'section' | 'row' | 'column' | 'rule'>;

export const place = (
  name: string,
  section: string,
  row: number,
  column: number,
  rule: ArtProblem['rule'],
): Place => ({ file: fileOf(name), section, row, column, rule });

/** Where each problem is, in a fixed order: the words are not compared. */
export const places = (problems: readonly ArtProblem[]): Place[] =>
  problems
    .map(({ file, section, row, column, rule }) => ({ file, section, row, column, rule }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

/** What `validate` says of those sources, which have no error of rule 1. */
export const judged = (files: ArtFiles): Place[] => places(validate(loadSources(artDir(files))));

/** What `loadSources` throws. */
export function grammar(files: ArtFiles): readonly ArtProblem[] {
  try {
    loadSources(artDir(files));
  } catch (error) {
    if (error instanceof ArtSourceError) return error.problems;
    throw error;
  }
  return [];
}

/* ---------- PNG ---------- */

export const HEX: Record<string, string> = {
  K: '2b2233',
  N: '4a3b5c',
  T: '6e6072',
  M: 'c9bdb8',
  C: 'fff4e0',
  P: 'f3dfc1',
  R: 'e4685d',
  B: 'a8392f',
  G: 'f29e4c',
  Y: 'ffd35c',
  L: '6bbf59',
  F: '2f6b45',
  S: '7ec8e3',
  E: '2d6a9f',
  H: 'f4a6c0',
  V: '7b4fa6',
};

/** Reads an 8 bit indexed PNG without filters, and says what is in it. */
export function decodePng(bytes: Uint8Array) {
  const data = Buffer.from(bytes);
  const signature = data.subarray(0, 8).toString('hex');
  const chunks: { type: string; body: Buffer; crcOk: boolean }[] = [];
  for (let at = 8; at < data.length; ) {
    const length = data.readUInt32BE(at);
    const covered = data.subarray(at + 4, at + 8 + length);
    chunks.push({
      type: covered.subarray(0, 4).toString('latin1'),
      body: covered.subarray(4),
      crcOk: crc32(covered) === data.readUInt32BE(at + 8 + length),
    });
    at += 12 + length;
  }
  const of = (type: string) =>
    Buffer.concat(chunks.filter((chunk) => chunk.type === type).map(({ body }) => body));
  const header = of('IHDR');
  const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const raw = inflateSync(of('IDAT'));
  const lines = Array.from({ length: height }, (_, y) =>
    raw.subarray(y * (width + 1), (y + 1) * (width + 1)),
  );
  return {
    signature,
    chunks,
    width,
    height,
    bitDepth: header[8],
    colourType: header[9],
    interlace: header[12],
    palette: of('PLTE').toString('hex').match(/.{6}/g) ?? [],
    transparency: [...of('tRNS')],
    raw,
    filters: [...new Set(lines.map((line) => line[0]))],
    grid: lines.map((line) => [...line.subarray(1)].map((index) => LEGEND[index]).join('')),
  };
}

export const pngGrid = (bytes: unknown): string[] => decodePng(bytes as Uint8Array).grid;
