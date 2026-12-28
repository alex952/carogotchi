/** Rules 2 to 9 of the design. */
import { composeFrame, composeRows, type PetRow, RECIPES } from './compose.ts';
import { isAtEdge, pixelAt } from './legend.ts';
import { EYE_HOLE, MOUTH_HOLE, type ReadSources, STAGES } from './parse.ts';
import { sourceFile } from './problem.ts';
import type {
  Anchor,
  ArtProblem,
  ArtSources,
  Grid,
  Recipe,
  SpeciesArt,
  SpeciesStage,
  Stage,
} from './types.ts';

const MAX_COLOURS = 6;
const GROUND_ROW = 28;
const AIR_COLUMNS = [0, 1, 2, 29, 30, 31];
const AIR_ROWS = [0, 1, 2, 3];
const FRAME_AIR_COLUMNS = [0, 1, 30, 31];
const HOLE_LAST_ROW = 24;
const HOLE_COLOURS = 'CPMYGLSHR';
const BOXES = {
  baby: { width: [14, 20], height: [12, 18] },
  adult: { width: [18, 26], height: [16, 24] },
} as const;
const GROWTH = 3;
const STILL_ROWS: readonly PetRow[] = ['idle', 'sleep', 'sad', 'ill'];
const MIN_DIFFERENCE = 12;
const MIN_DISTINCTION = { baby: 16, adult: 30 } as const;

/** What composing needs: the sheets of `unknown` play no part. */
type FrameSources = Parameters<typeof composeRows>[0];

type Report = (
  section: string,
  rule: ArtProblem['rule'],
  row: number,
  column: number,
  message: string,
) => void;

interface Pixel {
  readonly pixel: string;
  readonly row: number;
  readonly column: number;
}

/** Row by row. */
const pixelsOf = (grid: Grid): Pixel[] =>
  grid.flatMap((line, row) => Array.from(line, (pixel, column) => ({ pixel, row, column })));

const opaque = (grid: Grid): Pixel[] => pixelsOf(grid).filter(({ pixel }) => pixel !== '.');

/** The smallest rectangle that holds every opaque pixel. */
function boxOf(grid: Grid) {
  const pixels = opaque(grid);
  if (!pixels.length) return { row: 0, column: 0, width: 0, height: 0, bottom: -1 };
  const rows = pixels.map(({ row }) => row);
  const columns = pixels.map(({ column }) => column);
  const [row, column] = [Math.min(...rows), Math.min(...columns)];
  const bottom = Math.max(...rows);
  return {
    row,
    column,
    bottom,
    width: Math.max(...columns) - column + 1,
    height: bottom - row + 1,
  };
}

function checkColours(art: SpeciesArt, report: Report) {
  const seen = new Set<string>();
  const sections = { egg: art.egg, baby: art.baby.body, adult: art.adult.body };
  const all = new Set(Object.values(sections).flatMap((grid) => opaque(grid).map((p) => p.pixel)));
  for (const stage of STAGES) {
    for (const { pixel, row, column } of opaque(sections[stage])) {
      seen.add(pixel);
      if (seen.size > MAX_COLOURS) {
        const message = `species uses ${all.size} colours, maximum ${MAX_COLOURS}`;
        return report(stage, 2, row, column, message);
      }
    }
  }
}

function checkOutline(grid: Grid, section: string, report: Report) {
  for (const { pixel, row, column } of opaque(grid)) {
    if (pixel !== 'K' && isAtEdge(grid, row, column)) {
      report(section, 3, row, column, `outline pixel must be K, found ${pixel}`);
    }
  }
}

function checkGround(grid: Grid, section: string, report: Report) {
  const box = boxOf(grid);
  if (box.bottom !== GROUND_ROW) {
    const message = `lowest row is ${box.bottom}, expected ${GROUND_ROW}`;
    report(section, 4, box.row, box.column, message);
  }
}

function checkAir(
  grid: Grid,
  section: string,
  columns: readonly number[],
  rows: readonly number[],
  report: Report,
) {
  for (const { row, column } of opaque(grid)) {
    if (columns.includes(column)) {
      report(section, 5, row, column, `column ${column} must be transparent`);
    } else if (rows.includes(row)) {
      report(section, 5, row, column, `row ${row} must be transparent`);
    }
  }
}

/** The pixels of a map inside a hole whose top left corner is there. */
const pixelsIn = (
  grid: Grid,
  { x, y }: Anchor,
  { width, height }: { readonly width: number; readonly height: number },
): Pixel[] =>
  Array.from({ length: width * height }, (_, index) => {
    const row = y + Math.floor(index / width);
    const column = x + (index % width);
    return { row, column, pixel: pixelAt(grid, row, column) };
  });

function checkHoles(stage: SpeciesStage, section: string, report: Report) {
  const eyes = pixelsIn(stage.body, stage.eyes, EYE_HOLE);
  const mouth = pixelsIn(stage.body, stage.mouth, MOUTH_HOLE);
  /** Two holes at fault in the same pixel are one problem. */
  const reported = new Set<string>();
  for (const [name, own, other] of [
    ['eye', eyes, mouth],
    ['mouth', mouth, eyes],
  ] as const) {
    const overlaps = ({ row, column }: Pixel) =>
      other.some((pixel) => pixel.row === row && pixel.column === column);
    const faultOf = (pixel: Pixel): string | undefined => {
      if (pixel.pixel === '.' || isAtEdge(stage.body, pixel.row, pixel.column)) {
        return `${name} hole overlaps the outline`;
      }
      if (overlaps(pixel)) return `${name} hole overlaps the other hole`;
      if (pixel.row > HOLE_LAST_ROW) return `${name} hole must end at row ${HOLE_LAST_ROW}`;
      return undefined;
    };
    const atFault = own.find(faultOf);
    if (atFault) {
      const at = `${atFault.row},${atFault.column}`;
      if (!reported.has(at)) {
        report(section, 6, atFault.row, atFault.column, faultOf(atFault) as string);
      }
      reported.add(at);
      continue;
    }
    const wrong =
      own.find(({ pixel }) => !HOLE_COLOURS.includes(pixel)) ??
      own.find(({ pixel }) => pixel !== own[0]?.pixel);
    if (wrong) {
      const message = `${name} hole must be one colour of ${HOLE_COLOURS}`;
      report(section, 6, wrong.row, wrong.column, message);
    }
  }
}

function checkSizes(art: SpeciesArt, report: Report) {
  const boxes = { baby: boxOf(art.baby.body), adult: boxOf(art.adult.body) };
  for (const stage of ['baby', 'adult'] as const) {
    const { width, height, row, column } = boxes[stage];
    const limits = BOXES[stage];
    const fits =
      width >= limits.width[0] &&
      width <= limits.width[1] &&
      height >= limits.height[0] &&
      height <= limits.height[1];
    if (!fits) {
      const expected = `${limits.width.join(' to ')} by ${limits.height.join(' to ')}`;
      report(stage, 7, row, column, `${stage} box ${width}x${height} must be ${expected}`);
    }
  }
  const { baby, adult } = boxes;
  if (adult.width - baby.width < GROWTH && adult.height - baby.height < GROWTH) {
    const message =
      `adult box ${adult.width}x${adult.height} is not ${GROWTH} px larger than ` +
      `baby ${baby.width}x${baby.height}`;
    report('adult', 7, adult.row, adult.column, message);
  }
}

function checkStillStates(
  art: SpeciesArt,
  stage: 'baby' | 'adult',
  sources: FrameSources,
  report: Report,
) {
  const frames = STILL_ROWS.map((row) => ({
    row,
    grid: composeFrame(art[stage], RECIPES[row][0] as Recipe, sources.faces),
  }));
  frames.forEach((later, index) => {
    for (const earlier of frames.slice(0, index)) {
      const different = pixelsOf(later.grid).filter(
        ({ pixel, row, column }) => pixel !== pixelAt(earlier.grid, row, column),
      ).length;
      if (different < MIN_DIFFERENCE) {
        const box = boxOf(later.grid);
        const message =
          `${later.row}#0 differs from ${earlier.row}#0 by ${different} px, ` +
          `minimum ${MIN_DIFFERENCE}`;
        report(`${stage} ${later.row}#0`, 9, box.row, box.column, message);
      }
    }
  });
}

/**
 * Rule 8: between two Species, 16 pixels at least that are opaque in only one of the babies, and 30
 * between the adults. Each pair at fault is a problem of the later id. CONTRACTS-3.3.md.
 */
function checkDistinct(
  species: ArtSources['species'],
  reportOf: (speciesId: string) => Report,
): void {
  const byId = [...species].sort(([one], [other]) => (one < other ? -1 : 1));
  byId.forEach(([laterId, later], index) => {
    for (const [earlierId, earlier] of byId.slice(0, index)) {
      for (const stage of ['baby', 'adult'] as const) {
        const { body } = later[stage];
        const different = pixelsOf(body).filter(
          ({ pixel, row, column }) =>
            (pixel === '.') !== (pixelAt(earlier[stage].body, row, column) === '.'),
        ).length;
        const minimum = MIN_DISTINCTION[stage];
        if (different < minimum) {
          const box = boxOf(body);
          const message = `silhouette differs from ${earlierId} by ${different} px, minimum ${minimum}`;
          reportOf(laterId)(stage, 8, box.row, box.column, message);
        }
      }
    }
  });
}

/** The rules of pixels of every generated frame; one that its base map breaks is not judged again. */
function checkFrames(
  sources: FrameSources,
  id: string,
  stage: Stage,
  rowNames: readonly string[],
  sound: { readonly outline: boolean; readonly air: boolean },
  report: Report,
) {
  composeRows(sources, id, stage).forEach((frames, row) => {
    frames.forEach((frame, index) => {
      const section = `${stage} ${rowNames[row]}#${index}`;
      if (sound.outline) checkOutline(frame, section, report);
      if (sound.air) checkAir(frame, section, FRAME_AIR_COLUMNS, [], report);
    });
  });
}

export function judge(sources: ReadSources): ArtProblem[] {
  const problems: ArtProblem[] = [];
  const reporter =
    (relative: string): Report =>
    (section, rule, row, column, message) =>
      problems.push({ file: sourceFile(relative), section, row, column, rule, message });

  const { faces, unknown } = sources;
  for (const [id, art] of sources.species) {
    const report = reporter(`species/${id}.art.txt`);
    checkColours(art, report);
    /** Whose base map does not break the rules of its frames: they would only say the same again. */
    const [outlined, airy] = [new Set<Stage>(), new Set<Stage>()];
    for (const stage of STAGES) {
      const grid = stage === 'egg' ? art.egg : art[stage].body;
      const before = problems.length;
      checkOutline(grid, stage, report);
      if (problems.length === before) outlined.add(stage);
      checkAir(grid, stage, AIR_COLUMNS, AIR_ROWS, report);
      // Fewer columns than those of the map: a frame that moves aside can get into them.
      if (!opaque(grid).some(({ column }) => FRAME_AIR_COLUMNS.includes(column))) airy.add(stage);
      checkGround(grid, stage, report);
      if (stage !== 'egg') checkHoles(art[stage], stage, report);
    }
    checkSizes(art, report);
    // The frames need the faces.
    if (!faces) continue;
    const complete = { ...sources, faces };
    const soundness = (...stages: readonly Stage[]) => ({
      outline: stages.every((stage) => outlined.has(stage)),
      air: stages.every((stage) => airy.has(stage)),
    });
    // The newborn of `hatch` is the baby.
    checkFrames(complete, id, 'egg', ['wobble', 'hatch'], soundness('egg', 'baby'), report);
    for (const stage of ['baby', 'adult'] as const) {
      checkFrames(complete, id, stage, Object.keys(RECIPES), soundness(stage), report);
      checkStillStates(art, stage, complete, report);
    }
  }

  checkDistinct(sources.species, (id) => reporter(`species/${id}.art.txt`));

  if (unknown) {
    const report = reporter('unknown.art.txt');
    for (const stage of STAGES) {
      checkGround(unknown[stage], stage, report);
      checkAir(unknown[stage], stage, AIR_COLUMNS, AIR_ROWS, report);
    }
  }
  return problems;
}

export const validate = (sources: ArtSources): readonly ArtProblem[] => judge(sources);
