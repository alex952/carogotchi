/** «Frame recipes» of the design: how the frames of a sheet are made. */
import { emptyGrid, isAtEdge, mapGrid, pixelAt, SIDE } from './legend.ts';
import type {
  Anchor,
  ArtSources,
  Faces,
  Grid,
  Recipe,
  SpeciesArt,
  SpeciesStage,
  Stage,
} from './types.ts';

/** What composing needs of the sources. */
type FrameSources = Pick<ArtSources, 'species' | 'faces' | 'layers'>;

export type PetRow = 'idle' | 'eat' | 'sleep' | 'happy' | 'sad' | 'ill';

/** The rows of the sheet of a baby or an adult, in order. */
export const RECIPES: Readonly<Record<PetRow, readonly Recipe[]>> = {
  idle: [
    { dy: 0, dx: 0, eyes: 'open', mouth: 'neutral' },
    { dy: -1, dx: 0, eyes: 'open', mouth: 'neutral' },
  ],
  eat: [
    { dy: 0, dx: 0, eyes: 'open', mouth: 'open' },
    { dy: 0, dx: 0, eyes: 'happy', mouth: 'neutral' },
    { dy: 0, dx: 0, eyes: 'open', mouth: 'open' },
    { dy: 0, dx: 0, eyes: 'happy', mouth: 'smile' },
  ],
  sleep: [
    { dy: 1, dx: 0, eyes: 'closed', mouth: 'neutral' },
    { dy: 2, dx: 0, eyes: 'closed', mouth: 'neutral' },
  ],
  happy: [
    { dy: 0, dx: 0, eyes: 'happy', mouth: 'smile' },
    { dy: -2, dx: 0, eyes: 'happy', mouth: 'smile' },
    { dy: -3, dx: 0, eyes: 'happy', mouth: 'open' },
    { dy: -1, dx: 0, eyes: 'happy', mouth: 'smile' },
  ],
  sad: [
    { dy: 1, dx: 0, eyes: 'sad', mouth: 'frown' },
    { dy: 1, dx: 0, eyes: 'blink', mouth: 'frown' },
  ],
  ill: [
    { dy: 1, dx: -1, eyes: 'ill', mouth: 'open' },
    { dy: 1, dx: 1, eyes: 'ill', mouth: 'open' },
  ],
};

/** The feet stay on rows 27 and 28 when the drawing goes down. */
const FIXED_FROM = 27;
/** The upper half of the egg, which wobbles. */
const EGG_TOP = { first: 9, last: 18 } as const;
/** The front half of the egg, which hides the newborn; its first row is the edge of the shell. */
const SHELL = { first: 19, last: 28 } as const;
const HATCH_LIFT = 6;

/** Draws what is opaque in `over` on top of `under`, from `at`. */
export const overlay = (under: Grid, over: Grid, at: Anchor = { x: 0, y: 0 }): Grid =>
  mapGrid(under, (pixel, row, column) => {
    const top = pixelAt(over, row - at.y, column - at.x);
    return top === '.' ? pixel : top;
  });

/** Every opaque pixel at an edge becomes `K`, in one pass. */
const outline = (grid: Grid): Grid =>
  mapGrid(grid, (pixel, row, column) =>
    pixel !== '.' && isAtEdge(grid, row, column) ? 'K' : pixel,
  );

/** Down over the fixed feet, or up with everything. */
const moveDown = (grid: Grid, dy: number): Grid => {
  if (dy < 0) return mapGrid(grid, (_, row, column) => pixelAt(grid, row - dy, column));
  return mapGrid(grid, (pixel, row, column) =>
    row >= FIXED_FROM ? pixel : pixelAt(grid, row - dy, column),
  );
};

const moveSide = (grid: Grid, dx: number): Grid =>
  mapGrid(grid, (_, row, column) => pixelAt(grid, row, column - dx));

export function composeFrame(body: SpeciesStage, recipe: Recipe, faces: Faces): Grid {
  const faced = overlay(
    overlay(body.body, faces.eyes[recipe.eyes], body.eyes),
    faces.mouths[recipe.mouth],
    body.mouth,
  );
  return outline(moveSide(moveDown(faced, recipe.dy), recipe.dx));
}

const wobbled = (egg: Grid, dx: number): Grid =>
  outline(
    mapGrid(egg, (pixel, row, column) =>
      row >= EGG_TOP.first && row <= EGG_TOP.last ? pixelAt(egg, row, column - dx) : pixel,
    ),
  );

function eggRows(art: SpeciesArt, sources: FrameSources): Grid[][] {
  const { egg, baby } = art;
  const crack = sources.layers.get('crack')?.frames ?? [];
  const cracked = [0, 1, 2].map((frame) => overlay(egg, crack[frame] ?? []));
  const newborn = composeFrame(
    baby,
    { dy: -HATCH_LIFT, dx: 0, eyes: 'open', mouth: 'neutral' },
    sources.faces,
  );
  const shell = mapGrid(egg, (pixel, row) => {
    if (row < SHELL.first || row > SHELL.last || pixel === '.') return '.';
    return row === SHELL.first ? 'K' : pixel;
  });
  return [
    [egg, wobbled(egg, -1), egg, wobbled(egg, 1)],
    [...cracked, outline(overlay(newborn, shell))],
  ];
}

/** The frames of a sheet: one list per row, in the order of the sheet. */
export function composeRows(sources: FrameSources, speciesId: string, stage: Stage): Grid[][] {
  const art = sources.species.get(speciesId);
  if (!art) throw new Error(`There is no Species ${speciesId} in the sources`);
  if (stage === 'egg') return eggRows(art, sources);
  return Object.values(RECIPES).map((row) =>
    row.map((recipe) => composeFrame(art[stage], recipe, sources.faces)),
  );
}

/** Four columns of frames side by side; what a row does not fill is transparent. */
export const gridOfFrames = (rows: readonly (readonly Grid[])[]): Grid =>
  rows.flatMap((frames) =>
    Array.from({ length: SIDE }, (_, line) =>
      [0, 1, 2, 3].map((column) => frames[column]?.[line] ?? emptyGrid(SIDE, 1)[0]).join(''),
    ),
  );

export const composeSheet = (sources: ArtSources, speciesId: string, stage: Stage): Grid =>
  gridOfFrames(composeRows(sources, speciesId, stage));

export const silhouetteOf = (grid: Grid): Grid =>
  mapGrid(grid, (pixel) => (pixel === '.' ? '.' : 'K'));
