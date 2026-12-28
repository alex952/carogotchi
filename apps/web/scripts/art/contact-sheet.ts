/** The contact sheet, on which a person approves the art (E03-REQ-72 and 75). Never deployed. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { composeRows, overlay, silhouetteOf } from './compose.ts';
import { buildArt, difference, loadSources } from './files.ts';
import { LAYERS, SCENES } from './layout.ts';
import { emptyGrid, SIDE } from './legend.ts';
import { encodePng } from './png.ts';
import type { ArtSources, Grid } from './types.ts';

/** From the root of the repository. */
export const CONTACT_SHEET = 'docs/art/hoja-de-contacto.png';

const CELLS_PER_LINE = 16;
/** Of background around each cell. */
const GAP = 2;
const BACKGROUND = 'P';
const SCALE = 4;
/** Leaves an icon of 16×16 in the middle of its cell. */
const ICON_AT = { x: 8, y: 8 };

const BLANK = emptyGrid(SIDE, SIDE);

/** Three lines: the egg with the three silhouettes, the baby and the adult. */
function speciesLines(sources: ArtSources, id: string): Grid[][] {
  const [egg, baby, adult] = (['egg', 'baby', 'adult'] as const).map((stage) =>
    composeRows(sources, id, stage).flat(),
  ) as [Grid[], Grid[], Grid[]];
  const silhouettes = [egg, baby, adult].map(([first]) => silhouetteOf(first as Grid));
  return [[...egg, ...silhouettes], baby, adult];
}

/** A sky alone and then under each frame of each layer, in as many lines as it takes. */
function skyLines({ layers }: ArtSources, name: string): Grid[][] {
  const sky = layers.get(name)?.frames[0];
  if (!sky) return [];
  const effects = LAYERS.flatMap(([layer]) => layers.get(layer)?.frames ?? []);
  const cells = [sky, ...effects.map((frame) => overlay(sky, frame))];
  return Array.from({ length: Math.ceil(cells.length / CELLS_PER_LINE) }, (_, line) =>
    cells.slice(line * CELLS_PER_LINE, (line + 1) * CELLS_PER_LINE),
  );
}

/** The whole sheet with one letter per pixel of the drawings: the PNG has 4×4 of its own for each. */
export function contactSheet(sources: ArtSources, icons: readonly Grid[]): Grid {
  const { egg, baby, adult } = sources.unknown;
  const lines = [
    ...[...sources.species.keys()].sort().flatMap((id) => speciesLines(sources, id)),
    ...SCENES.flatMap((name) => skyLines(sources, name)),
    [egg, baby, adult, ...icons.map((icon) => overlay(BLANK, icon, ICON_AT))],
  ];
  const gap = '.'.repeat(GAP);
  const between = emptyGrid(GAP + CELLS_PER_LINE * (SIDE + GAP), GAP);
  const sheet = lines.flatMap((cells) => [
    ...between,
    ...BLANK.map((blank, row) =>
      Array.from({ length: CELLS_PER_LINE }, (_, cell) => gap + (cells[cell]?.[row] ?? blank))
        .join('')
        .concat(gap),
    ),
  ]);
  return [...sheet, ...between].map((row) => row.replaceAll('.', BACKGROUND));
}

const enlarge = (grid: Grid): Grid =>
  grid.flatMap((row) =>
    Array<string>(SCALE).fill(Array.from(row, (pixel) => pixel.repeat(SCALE)).join('')),
  );

/**
 * `art:sheet` for a folder with the layout of `apps/web`, inside its repository. Gives the path that
 * it wrote from the root of that repository, or nothing if the pixels were already those.
 */
export function writeContactSheet(webDir: string, icons: readonly Grid[]): readonly string[] {
  const artDir = path.join(webDir, 'art');
  // Only to judge the sources as `art:build` does: it throws if a rule is broken.
  buildArt(artDir);
  const png = encodePng(enlarge(contactSheet(loadSources(artDir), icons)));
  const file = path.join(webDir, '../..', CONTACT_SHEET);
  if (existsSync(file) && !difference(file, png)) return [];
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, png);
  return [CONTACT_SHEET];
}
