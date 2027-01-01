/** Rule 1: the grammar of the `.art.txt` files. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LAYERS, SCENES } from './layout.ts';
import { LEGEND, SIDE } from './legend.ts';
import { sourceFile } from './problem.ts';
import type {
  Anchor,
  ArtProblem,
  ArtSources,
  Faces,
  Grid,
  LayerArt,
  SpeciesArt,
  Stage,
} from './types.ts';

export const STAGES: readonly Stage[] = ['egg', 'baby', 'adult'];
const EYES = ['open', 'blink', 'closed', 'happy', 'sad', 'ill'] as const;
const MOUTHS = ['neutral', 'open', 'smile', 'frown'] as const;

export const EYE_HOLE = { width: 12, height: 4 } as const;
export const MOUTH_HOLE = { width: 6, height: 3 } as const;

const MIN_MS = 200;
const BACKGROUND_MS = 200;
const MAX_LAYER_FRAMES = 4;
/** `hatch` needs the three frames of the crack. */
const CRACK_FRAMES = 3;

/** What was read without errors of grammar. A file with one is left out. */
export interface ReadSources extends Omit<ArtSources, 'faces' | 'unknown' | 'icon'> {
  readonly faces: Faces | undefined;
  readonly unknown: ArtSources['unknown'] | undefined;
  readonly icon: Grid | undefined;
}

interface Section {
  readonly name: string;
  readonly keys: Map<string, string>;
  readonly rows: string[];
  /** A blank line or a comment has ended it. */
  closed: boolean;
}

type Report = (section: string, row: number, column: number, message: string) => void;

interface SectionShape {
  readonly width: number;
  readonly height: number;
  readonly keys: readonly string[];
}

interface FileShape {
  readonly type: 'species' | 'faces' | 'layer' | 'unknown' | 'icon';
  readonly letters: string;
  /** Keys before the first section. */
  readonly headerKeys: readonly string[];
  /** The sections that the file may have. */
  readonly sections: ReadonlyMap<string, SectionShape>;
  /** Those that it must have, given those that it has. */
  readonly required: (present: ReadonlySet<string>) => readonly string[];
}

const map32 = (keys: readonly string[] = []): SectionShape => ({ width: SIDE, height: SIDE, keys });

const SPECIES_SHAPE: FileShape = {
  type: 'species',
  letters: LEGEND,
  headerKeys: [],
  sections: new Map([
    ['egg', map32()],
    ['baby', map32(['eyes', 'mouth'])],
    ['adult', map32(['eyes', 'mouth'])],
  ]),
  required: () => STAGES,
};

const UNKNOWN_SHAPE: FileShape = {
  type: 'unknown',
  letters: '.TC',
  headerKeys: [],
  sections: new Map(STAGES.map((stage) => [stage, map32()])),
  required: () => STAGES,
};

const ICON_SHAPE: FileShape = {
  type: 'icon',
  letters: LEGEND,
  headerKeys: [],
  sections: new Map([['icon', map32()]]),
  required: () => ['icon'],
};

const FACE_SECTIONS = new Map<string, SectionShape>([
  ...EYES.map((name) => [`eyes ${name}`, { ...EYE_HOLE, keys: [] }] as const),
  ...MOUTHS.map((name) => [`mouth ${name}`, { ...MOUTH_HOLE, keys: [] }] as const),
]);

const FACES_SHAPE: FileShape = {
  type: 'faces',
  letters: '.KCH',
  headerKeys: [],
  sections: FACE_SECTIONS,
  required: () => [...FACE_SECTIONS.keys()],
};

const layerShape = (name: string): FileShape => {
  const count = name.startsWith('sky-') ? 1 : MAX_LAYER_FRAMES;
  const names = Array.from({ length: count }, (_, index) => String(index));
  return {
    type: 'layer',
    letters: LEGEND,
    headerKeys: ['ms'],
    sections: new Map(names.map((section) => [section, map32()])),
    // Consecutive from 0.
    required: (present) => {
      const last = names.findLastIndex((section) => present.has(section));
      const atLeast = name === 'crack' ? CRACK_FRAMES - 1 : 0;
      return names.slice(0, Math.max(last, atLeast) + 1);
    },
  };
};

/** Those with a row in `layers.png` or a column in `scenes.png`. */
const LAYER_NAMES: readonly string[] = [...LAYERS.map(([name]) => name), ...SCENES];

const KEY_LINE = /^([^=]*?)\s*=\s*(.*)$/;

/** Splits a file into its sections, checking header, keys and sections. */
function readSections(text: string, shape: FileShape, report: Report) {
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const header = `# art v1 ${shape.type}`;
  let start = 1;
  if (lines[0] !== header) {
    report('header', 0, 0, `expected the header "${header}"`);
    if (!lines[0]?.startsWith('#')) start = 0;
  }

  const headerKeys = new Map<string, string>();
  const sections = new Map<string, Section>();
  const present = new Set<string>();
  let current: Section | undefined;

  const addKey = (line: string) => {
    const [, key = '', value = ''] = KEY_LINE.exec(line) ?? [];
    const where = current?.name ?? 'header';
    const allowed = current ? shape.sections.get(current.name)?.keys : shape.headerKeys;
    const keys = current?.keys ?? headerKeys;
    if (line !== `${key} = ${value}` || !allowed?.includes(key)) {
      report(where, 0, 0, `unknown key or wrong form: ${line}`);
    } else if (current?.rows.length) {
      report(where, 0, 0, `key ${key} must come before the map`);
    } else if (keys.has(key)) {
      report(where, 0, 0, `repeated key ${key}`);
    } else {
      keys.set(key, value);
    }
  };

  for (const line of lines.slice(start)) {
    const name = /^\[(.*)\]$/.exec(line)?.[1];
    if (line === '' || line.startsWith('#')) {
      if (current) current.closed = true;
    } else if (name !== undefined) {
      current = { name, keys: new Map(), rows: [], closed: false };
      if (!shape.sections.has(name)) report(name, 0, 0, 'unknown section');
      else if (sections.has(name)) report(name, 0, 0, 'repeated section');
      else sections.set(name, current);
      present.add(name);
    } else if (line.includes('=')) {
      addKey(line);
    } else if (!current) {
      report('header', 0, 0, 'a row outside a section');
    } else {
      if (current.closed) {
        report(current.name, current.rows.length, 0, 'a blank line or a comment inside the map');
        current.closed = false;
      }
      current.rows.push(line);
    }
  }

  for (const name of shape.required(present)) {
    if (!sections.has(name)) report(name, 0, 0, 'missing section');
  }
  return { headerKeys, sections };
}

/** The size and the letters of one map. */
function checkMap({ name, rows }: Section, shape: FileShape, report: Report) {
  const size = shape.sections.get(name);
  if (!size) return;
  const { width, height } = size;
  rows.forEach((line, row) => {
    const pixels = Array.from(line);
    if (row < height && pixels.length !== width) {
      const column = Math.min(pixels.length, width);
      report(name, row, column, `expected ${width} columns, found ${pixels.length}`);
    }
    pixels.forEach((pixel, column) => {
      if (!shape.letters.includes(pixel)) report(name, row, column, `unknown character ${pixel}`);
    });
  });
  if (rows.length !== height) {
    const row = Math.min(rows.length, height);
    report(name, row, 0, `expected ${height} rows, found ${rows.length}`);
  }
}

function readAnchor(
  section: Section,
  key: 'eyes' | 'mouth',
  hole: { readonly width: number; readonly height: number },
  report: Report,
): Anchor {
  const value = section.keys.get(key);
  const [, x, y] = /^(\d+),(\d+)$/.exec(value ?? '') ?? [];
  const anchor = { x: Number(x), y: Number(y) };
  if (value === undefined) report(section.name, 0, 0, `missing key ${key}`);
  else if (!(anchor.x + hole.width <= SIDE && anchor.y + hole.height <= SIDE)) {
    report(section.name, 0, 0, `${key} must be x,y of a hole inside the map, found ${value}`);
  }
  return anchor;
}

const artFiles = (artDir: string, folder: string): readonly string[] => {
  const directory = path.join(artDir, folder);
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((file) => file.endsWith('.art.txt'))
    .sort()
    .map((file) => file.slice(0, -'.art.txt'.length));
};

export function readSources(artDir: string): { sources: ReadSources; problems: ArtProblem[] } {
  const problems: ArtProblem[] = [];

  /** Reads one file and gives what `build` makes of it, or nothing if it has an error. */
  const readFile = <Result>(
    relative: string,
    shape: FileShape,
    build: (read: ReturnType<typeof readSections>, report: Report) => Result,
  ): Result | undefined => {
    const before = problems.length;
    const report: Report = (section, row, column, message) =>
      problems.push({ file: sourceFile(relative), section, row, column, rule: 1, message });
    const file = path.join(artDir, relative);
    if (!existsSync(file)) {
      report('header', 0, 0, 'the file is missing');
      return undefined;
    }
    const read = readSections(readFileSync(file, 'utf8'), shape, report);
    for (const section of read.sections.values()) checkMap(section, shape, report);
    const result = build(read, report);
    return problems.length === before ? result : undefined;
  };

  const rowsOf = (sections: ReadonlyMap<string, Section>, name: string): Grid =>
    sections.get(name)?.rows ?? [];

  const species = new Map<string, SpeciesArt>();
  for (const id of artFiles(artDir, 'species')) {
    const art = readFile(`species/${id}.art.txt`, SPECIES_SHAPE, ({ sections }, report) => {
      const stage = (name: 'baby' | 'adult') => {
        const section = sections.get(name);
        const none = { x: 0, y: 0 };
        return {
          body: rowsOf(sections, name),
          eyes: section ? readAnchor(section, 'eyes', EYE_HOLE, report) : none,
          mouth: section ? readAnchor(section, 'mouth', MOUTH_HOLE, report) : none,
        };
      };
      return { egg: rowsOf(sections, 'egg'), baby: stage('baby'), adult: stage('adult') };
    });
    if (art) species.set(id, art);
  }

  const faces = readFile('faces.art.txt', FACES_SHAPE, ({ sections }) => {
    const glyphs = <Name extends string>(part: string, names: readonly Name[]) =>
      Object.fromEntries(
        names.map((name) => [name, rowsOf(sections, `${part} ${name}`)]),
      ) as Record<Name, Grid>;
    return { eyes: glyphs('eyes', EYES), mouths: glyphs('mouth', MOUTHS) };
  });

  const layers = new Map<string, LayerArt>();
  for (const name of artFiles(artDir, 'layers')) {
    const layer = readFile(`layers/${name}.art.txt`, layerShape(name), (read, report) => {
      if (!LAYER_NAMES.includes(name)) {
        report('header', 0, 0, `orphan: no sheet has a place for the layer ${name}`);
      }
      const value = read.headerKeys.get('ms');
      const ms = /^\d+$/.test(value ?? '') ? Number(value) : Number.NaN;
      const isBackground = name.startsWith('sky-');
      if (value === undefined) report('header', 0, 0, 'missing key ms');
      else if (isBackground ? ms !== BACKGROUND_MS : !(ms >= MIN_MS)) {
        const expected = isBackground ? `${BACKGROUND_MS}` : `at least ${MIN_MS}`;
        report('header', 0, 0, `ms must be ${expected}, found ${value}`);
      }
      const sections = [...read.sections.values()].sort((a, b) => Number(a.name) - Number(b.name));
      const frames = sections.map((section) => section.rows);
      if (isBackground) {
        const rows = frames[0] ?? [];
        const row = rows.findIndex((line) => line.includes('.'));
        if (row >= 0) {
          report('0', row, rows[row]?.indexOf('.') ?? 0, 'a background has no transparent pixel');
        }
      }
      return { ms, frames };
    });
    if (layer) layers.set(name, layer);
  }

  const unknown = readFile('unknown.art.txt', UNKNOWN_SHAPE, ({ sections }) => ({
    egg: rowsOf(sections, 'egg'),
    baby: rowsOf(sections, 'baby'),
    adult: rowsOf(sections, 'adult'),
  }));

  const icon = readFile('app-icon.art.txt', ICON_SHAPE, ({ sections }) => rowsOf(sections, 'icon'));

  return { sources: { species, faces, layers, unknown, icon }, problems };
}
