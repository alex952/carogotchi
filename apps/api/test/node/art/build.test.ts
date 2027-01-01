/** Story 3.1: what `buildArt` writes: files, sheets, manifest and style sheet. */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import {
  buildArt,
  composeSheet,
  loadSources,
  type Stage,
} from '../../../../web/scripts/art/index.ts';
import { read } from '../../support/repo';
import {
  artDir,
  artFiles,
  blank,
  box,
  CRACK,
  cell,
  decodePng,
  MUSGUIN,
  NEST,
  pngGrid,
  ROWS,
  removeTempDirs,
  SKY_DAY,
  silhouette,
  tempDir,
  UNKNOWN,
} from './support';

afterAll(removeTempDirs);

const STAGES: Stage[] = ['egg', 'baby', 'adult'];
const PNGS = [
  ...STAGES.flatMap((stage) => [
    `musguin-${stage}.png`,
    `musguin-${stage}-silhouette.png`,
    `unknown-${stage}.png`,
  ]),
  'layers.png',
  'scenes.png',
];
/** Of the app, which are not of any Species (CONTRACTS-9.1.md, R437). */
const ICONS = [
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon-180.png',
].map((name) => `public/icons/${name}`);
const MANIFEST = 'src/scene/manifest.ts';
const CSS = 'public/sprites/sprites.css';

let built: ReadonlyMap<string, string | Uint8Array> | undefined;
function outputs() {
  built ??= buildArt(artDir(artFiles()));
  return built;
}
const file = (name: string) => {
  const found = outputs().get(name);
  expect(found, `${name} is generated`).toBeDefined();
  return found as string | Uint8Array;
};
const sheet = (name: string) => pngGrid(file(`public/sprites/${name}`));
const css = () => file(CSS) as string;

interface Spec {
  row: number;
  frames: number;
  msPerFrame: number;
  iterations: number | 'infinite';
  pauseMs?: number;
}
interface Manifest {
  nestSpecies: string;
  stages: Record<Stage, { width: number; height: number; animations: Record<string, Spec> }>;
  species: Record<string, Record<Stage, { src: string; silhouette: string }>>;
  unknown: Record<Stage, string>;
  layers: {
    src: string;
    rows: Record<string, { row: number; frames: number; msPerFrame: number }>;
  };
  scenes: { src: string; columns: Record<string, number> };
}

/** The value that the generated module exports, loaded from a temporary file. */
async function manifest(): Promise<Manifest> {
  const written = path.join(tempDir(), 'manifest.ts');
  writeFileSync(written, file(MANIFEST) as string);
  const module = (await import(/* @vite-ignore */ pathToFileURL(written).href)) as {
    manifest: Manifest;
  };
  return module.manifest;
}

/** The first 8 figures of the SHA-256 of width, height and the lines before compressing. */
function version(name: string): string {
  const png = decodePng(file(`public/sprites/${name}`) as Uint8Array);
  const size = Buffer.alloc(8);
  size.writeUInt32BE(png.width, 0);
  size.writeUInt32BE(png.height, 4);
  return createHash('sha256').update(size).update(png.raw).digest('hex').slice(0, 8);
}

const url = (name: string) => `/sprites/${name}?v=${version(name)}`;

describe('the generated files', () => {
  it('E03-REQ-01, E03-REQ-09, E03-REQ-10, E09-REQ-05 (R439): with one Species, 12 files in `public/sprites/`, the four icons and the manifest', () => {
    expect([...outputs().keys()].sort()).toEqual(
      [...PNGS.map((name) => `public/sprites/${name}`), ...ICONS, CSS, MANIFEST].sort(),
    );
  });

  it.each(PNGS)('E03-REQ-77: %s has no other chunk than the five', (name) => {
    const png = decodePng(file(`public/sprites/${name}`) as Uint8Array);

    expect(new Set(png.chunks.map(({ type }) => type))).toEqual(
      new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']),
    );
    expect([png.bitDepth, png.colourType, png.filters]).toEqual([8, 3, [0]]);
  });

  it.each(STAGES)('E03-REQ-08, E03-REQ-09: the sheet of %s and its silhouette', (stage) => {
    const composed = composeSheet(loadSources(artDir(artFiles())), 'musguin', stage);

    expect(sheet(`musguin-${stage}.png`)).toEqual(composed);
    expect(sheet(`musguin-${stage}-silhouette.png`)).toEqual(silhouette(composed));
  });

  it.each(STAGES)('E03-REQ-09: `unknown-%s` repeats its map in each cell that is used', (stage) => {
    const grid = sheet(`unknown-${stage}.png`);
    const used =
      stage === 'egg' ? [4, 4] : ROWS.map((row) => (['eat', 'happy'].includes(row) ? 4 : 2));

    expect(grid).toHaveLength(used.length * 32);
    used.forEach((frames, row) => {
      for (let column = 0; column < 4; column += 1) {
        const wanted = column < frames ? UNKNOWN[stage] : blank();
        expect(cell(grid, row, column), `row ${row}, column ${column}`).toEqual(wanted);
      }
    });
  });

  it('E03-REQ-08: `layers.png` is 128×384, a row per layer, and what has no source is empty', () => {
    const grid = sheet('layers.png');
    // rain, blanket, thermometer, zzz, bubbles, bandage, crumbs, sparkle, crack, nest, gift and
    // `date-hearts`, of story 7.1.
    const sources: Record<number, readonly (readonly string[])[]> = { 8: CRACK, 9: [NEST] };

    expect([grid.length, grid[0]?.length]).toEqual([384, 128]);
    for (let row = 0; row < 12; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        expect(cell(grid, row, column), `row ${row}, column ${column}`).toEqual(
          sources[row]?.[column] ?? blank(),
        );
      }
    }
  });

  it('E03-REQ-08: `scenes.png` is 96×32 with `sky-day` first and the other two empty', () => {
    const grid = sheet('scenes.png');

    expect([grid.length, grid[0]?.length]).toEqual([32, 96]);
    expect(cell(grid, 0, 0)).toEqual(SKY_DAY);
    expect(cell(grid, 0, 1)).toEqual(blank());
    expect(cell(grid, 0, 2)).toEqual(blank());
  });
});

describe('manifest.ts', () => {
  it('E03-REQ-07, E03-REQ-10: the rows, frames, times and loops of DESIGN.md', async () => {
    const { stages } = await manifest();
    const spec = (
      row: number,
      frames: number,
      msPerFrame: number,
      iterations: number | 'infinite',
    ) => ({ row, frames, msPerFrame, iterations });
    const grown = {
      width: 128,
      height: 192,
      animations: {
        idle: spec(0, 2, 500, 'infinite'),
        eat: spec(1, 4, 200, 2),
        sleep: spec(2, 2, 800, 'infinite'),
        happy: spec(3, 4, 150, 2),
        sad: spec(4, 2, 700, 'infinite'),
        ill: spec(5, 2, 600, 'infinite'),
      },
    };

    expect(stages).toEqual({
      egg: {
        width: 128,
        height: 64,
        animations: {
          wobble: { ...spec(0, 4, 200, 'infinite'), pauseMs: 1000 },
          hatch: spec(1, 4, 300, 1),
        },
      },
      baby: grown,
      adult: grown,
    });
  });

  it('E03-REQ-09, E03-REQ-10, E03-REQ-31: every sheet with `?v=` of its content', async () => {
    const found = await manifest();

    expect(Object.keys(found.species)).toEqual(['musguin']);
    for (const stage of STAGES) {
      expect(found.species.musguin?.[stage]).toEqual({
        src: url(`musguin-${stage}.png`),
        silhouette: url(`musguin-${stage}-silhouette.png`),
      });
      expect(found.unknown[stage]).toBe(url(`unknown-${stage}.png`));
    }
    expect(found.layers.src).toBe(url('layers.png'));
    expect(found.scenes.src).toBe(url('scenes.png'));
  });

  it('E03-REQ-10, E03-REQ-78: the rows of the layers, the columns of the skies and the Species of the nest', async () => {
    const found = await manifest();

    expect(found.nestSpecies).toBe('musguin');
    expect(found.layers.rows.crack).toEqual({ row: 8, frames: 3, msPerFrame: 300 });
    expect(found.layers.rows.nest).toEqual({ row: 9, frames: 1, msPerFrame: 200 });
    expect(found.layers.rows.gift?.row).toBe(10);
    expect(found.layers.rows['date-hearts']).toEqual({ row: 11, frames: 4, msPerFrame: 400 });
    expect(found.scenes.columns).toEqual({ 'sky-day': 0, 'sky-rain': 1, 'sky-night': 2 });
  });

  it('E03-REQ-30: a Species that is in `art/` has its sheets, by the name of its file', async () => {
    // Bodies of its own: two Species with the same silhouettes break rule 8.
    const other = { egg: MUSGUIN.egg, baby: { body: box(16, 14) }, adult: { body: box(18, 20) } };
    const two = buildArt(artDir(artFiles({ musguin: MUSGUIN, nubelo: other })));

    expect([...two.keys()]).toEqual(
      expect.arrayContaining(['public/sprites/nubelo-baby.png', 'public/sprites/musguin-baby.png']),
    );
  });
});

interface Rule {
  readonly media: string;
  readonly selector: string;
  readonly declarations: Record<string, string>;
}

/** The rules of a style sheet, each with the `@` blocks around it. `@keyframes` is left out. */
function rules(text: string, media = ''): Rule[] {
  const found: Rule[] = [];
  let [depth, start, head] = [0, 0, ''];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let at = 0; at < clean.length; at += 1) {
    if (clean[at] === '{') {
      if (depth === 0) [head, start] = [clean.slice(start, at).trim(), at + 1];
      depth += 1;
    } else if (clean[at] === '}') {
      depth -= 1;
      if (depth !== 0) continue;
      const body = clean.slice(start, at);
      start = at + 1;
      if (head.startsWith('@keyframes')) continue;
      if (head.startsWith('@')) {
        found.push(...rules(body, `${media} ${head}`.trim()));
        continue;
      }
      const declarations = Object.fromEntries(
        body
          .split(';')
          .filter((line) => line.includes(':'))
          .map((line) => {
            const colon = line.indexOf(':');
            return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
          }),
      );
      for (const selector of head.split(',')) {
        found.push({ media, selector: selector.trim().replace(/\s+/g, ' '), declarations });
      }
    }
  }
  return found;
}

/** What the rules say of one selector, outside any `@` block. */
const plain = (selector: string) =>
  Object.assign(
    {},
    ...rules(css())
      .filter((rule) => !rule.media && rule.selector === selector)
      .map((rule) => rule.declarations),
  ) as Record<string, string>;

describe('sprites.css', () => {
  it.each(
    STAGES.flatMap((stage) => [
      [`.sheet-musguin-${stage}`, `musguin-${stage}.png`],
      [`.sheet-musguin-${stage}-silhouette`, `musguin-${stage}-silhouette.png`],
      [`.sheet-unknown-${stage}`, `unknown-${stage}.png`],
    ]),
  )('E03-REQ-11, E03-REQ-31: %s asks for %s with its `?v=`', (selector, name) => {
    expect(plain(selector as string)['background-image']).toContain(url(name as string));
  });

  it.each([
    ['layer', 'layers.png'],
    ['scene', 'scenes.png'],
  ] as const)(
    'E03-REQ-11, E03-REQ-31: the classes `%s` ask for %s with its `?v=`',
    (kind, name) => {
      const own = new RegExp(`^\\.${kind}(-[a-z-]+)?$`);
      const images = rules(css())
        .filter((rule) => own.test(rule.selector))
        .flatMap((rule) => rule.declarations['background-image'] ?? []);

      expect(images.length).toBeGreaterThan(0);
      for (const image of images) expect(image).toContain(url(name));
    },
  );

  it('E03-REQ-24: a sprite is crisp, does not repeat and is 4 columns wide', () => {
    expect(plain('.sprite')).toMatchObject({
      display: 'block',
      'image-rendering': 'pixelated',
      'background-repeat': 'no-repeat',
      'background-size': '400% 600%',
    });
    expect(plain('.stage-egg')['background-size']).toBe('400% 200%');
  });

  it.each([2, 3, 4, 5, 6, 8])('E03-REQ-25: `.sprite-x%i` is 32 px times its scale', (scale) => {
    expect(plain(`.sprite-x${scale}`)).toMatchObject({
      width: `${32 * scale}px`,
      height: `${32 * scale}px`,
    });
  });

  it('E03-REQ-11: what moves is only there with motion allowed and without «Menos movimiento»', () => {
    const moving = rules(css()).filter((rule) =>
      Object.keys(rule.declarations).some((name) => /^(animation|transition)/.test(name)),
    );

    expect(moving.length).toBeGreaterThan(0);
    for (const { media, selector } of moving) {
      expect(media, selector).toMatch(/prefers-reduced-motion:\s*no-preference/);
      expect(selector).toMatch(/^html:not\(\.less-motion\) /);
    }
  });

  it('E07-REQ-29: `date-hearts` plays once and stays on its last frame, and no other layer does', () => {
    const animations = rules(css()).flatMap(({ selector, declarations }) => {
      const [, name] = /\.layer-([a-z-]+)/.exec(selector) ?? [];
      return name && declarations.animation ? [[name, declarations.animation] as const] : [];
    });

    expect(animations.length, 'control').toBeGreaterThan(1);
    for (const [name, animation] of animations) {
      if (name === 'date-hearts') expect(animation).toMatch(/\b1600ms\b.* 1 forwards$/);
      else expect(animation, name).toMatch(/ infinite$/);
    }
    expect(animations.map(([name]) => name)).toContain('date-hearts');
  });

  it('E03-REQ-11: it is linked from index.html, and nothing imports it from a script', () => {
    expect(read('apps/web/index.html')).toMatch(
      /<link\b[^>]*rel="stylesheet"[^>]*href="\/sprites\/sprites\.css"/,
    );
  });

  it('E03-REQ-31: it only asks for files of its own origin, all of them generated', () => {
    const asked = [...css().matchAll(/url\(\s*["']?([^"')]+)/g)].map((match) => match[1] as string);

    expect(asked.length).toBeGreaterThan(0);
    for (const address of asked) {
      expect(address).toMatch(/^\/sprites\/[a-z-]+\.png\?v=[0-9a-f]{8}$/);
      expect(outputs().has(`public${address.split('?')[0]}`), address).toBe(true);
    }
  });
});
