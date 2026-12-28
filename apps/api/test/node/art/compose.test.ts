/** Story 3.1: how frames and sheets are composed (CONTRACTS-3.1.md, «The generator»). */
import { afterAll, describe, expect, it } from 'vitest';
import {
  composeFrame,
  composeSheet,
  loadSources,
  type Recipe,
  type Stage,
  silhouetteOf,
} from '../../../../web/scripts/art/index.ts';
import {
  ADULT_MAP,
  BABY_MAP,
  EGG_MAP,
  WORKED_BASE,
  WORKED_IDLE_1,
  WORKED_SLEEP_0,
} from './musguin';
import {
  artDir,
  artFiles,
  blank,
  CRACK,
  cell,
  cracked,
  differences,
  FACES,
  hatched,
  leaning,
  RECIPES,
  ROWS,
  reference,
  removeTempDirs,
  silhouette,
  stageOf,
} from './support';

afterAll(removeTempDirs);

/** Rows 12 to 29 of the worked example in a whole frame. */
const worked = (rows: readonly string[]) => [...blank(32, 12), ...rows, ...blank(32, 2)];

const frameOf = (row: keyof typeof RECIPES, at = 0, body = BABY_MAP) =>
  composeFrame(stageOf(body), RECIPES[row][at] as Recipe, FACES);

describe('the worked example of the design', () => {
  it('control: the base of the example is the map of DESIGN.md', () => {
    expect(worked(WORKED_BASE)).toEqual(BABY_MAP);
  });

  it('E03-REQ-04, E03-REQ-06: «idle 1» goes up one pixel, feet included, with its face', () => {
    expect(frameOf('idle', 1)).toEqual(worked(WORKED_IDLE_1));
  });

  it('E03-REQ-04, E03-REQ-06: «sleep 0» goes down over its feet and gets its outline again', () => {
    expect(frameOf('sleep', 0)).toEqual(worked(WORKED_SLEEP_0));
  });

  it.each([
    ['sleep#0 and idle#0', 'sleep', 'idle', 106],
    ['sad#0 and idle#0', 'sad', 'idle', 104],
    ['ill#0 and idle#0', 'ill', 'idle', 114],
    ['sleep#0 and ill#0', 'sleep', 'ill', 90],
    ['sad#0 and ill#0', 'sad', 'ill', 92],
    ['sleep#0 and sad#0', 'sleep', 'sad', 12],
  ] as const)('E03-REQ-06, E03-REQ-21: %s differ by the pixels that it says', (...row) => {
    const [, one, other, count] = row;
    expect(differences(frameOf(one), frameOf(other))).toBe(count);
  });
});

describe('every recipe of a baby and an adult', () => {
  const frames = ROWS.flatMap((row) => RECIPES[row].map((recipe, at) => ({ row, at, recipe })));

  it('control: the table has 16 frames', () => {
    expect(frames).toHaveLength(16);
  });

  for (const [stage, body] of [
    ['baby', BABY_MAP],
    ['adult', ADULT_MAP],
  ] as const) {
    it.each(frames)(`E03-REQ-06, E03-REQ-04: ${stage} $row#$at`, ({ recipe }) => {
      expect(composeFrame(stageOf(body), recipe, FACES)).toEqual(reference(stageOf(body), recipe));
    });
  }

  it('E03-REQ-06: a shift down keeps rows 27 and 28 and drops the lowest of the rows that move', () => {
    const [still, down] = [frameOf('idle', 0), frameOf('sleep', 1)];

    expect(down.slice(27)).toEqual(still.slice(27));
    // Two pixels down: the top two rows of the drawing, rows 13 and 14, are empty now.
    expect(down.slice(13, 15)).toEqual(blank(32, 2));
  });
});

const STAGES: Stage[] = ['egg', 'baby', 'adult'];
const sheetOf = (stage: Stage) => composeSheet(loadSources(artDir(artFiles())), 'musguin', stage);

describe('the sheets', () => {
  it.each([
    ['egg', 64],
    ['baby', 192],
    ['adult', 192],
  ] as const)('E03-REQ-08: the sheet of %s is 128×%i', (stage, height) => {
    const sheet = sheetOf(stage);

    expect(sheet).toHaveLength(height);
    expect(new Set(sheet.map((line) => line.length))).toEqual(new Set([128]));
  });

  for (const [stage, body] of [
    ['baby', BABY_MAP],
    ['adult', ADULT_MAP],
  ] as const) {
    it(`E03-REQ-07, E03-REQ-08: ${stage} has the six rows in order, and the cells left over are empty`, () => {
      const sheet = sheetOf(stage);

      ROWS.forEach((row, at) => {
        for (let column = 0; column < 4; column += 1) {
          const recipe = RECIPES[row][column];
          const wanted = recipe ? reference(stageOf(body), recipe) : blank();
          expect(cell(sheet, at, column), `${row}#${column}`).toEqual(wanted);
        }
      });
    });
  }

  it('E03-REQ-05: `wobble` is still, the upper half to the left, still and to the right', () => {
    const sheet = sheetOf('egg');

    ([0, -1, 0, 1] as const).forEach((dx, column) => {
      expect(cell(sheet, 0, column), `wobble#${column}`).toEqual(leaning(EGG_MAP, dx));
    });
    expect(leaning(EGG_MAP, -1), 'control: it leans').not.toEqual(EGG_MAP);
    expect(cell(sheet, 0, 1).slice(19), 'the lower half stays').toEqual(EGG_MAP.slice(19));
  });

  it('E03-REQ-05: `hatch` 0 to 2 are the egg with the three cracks', () => {
    const sheet = sheetOf('egg');

    CRACK.forEach((crack, column) => {
      expect(cell(sheet, 1, column), `hatch#${column}`).toEqual(cracked(EGG_MAP, crack));
    });
  });

  it('E03-REQ-05: `hatch` 3 is the baby 6 px up behind the front half of the shell', () => {
    const last = cell(sheetOf('egg'), 1, 3);

    expect(last).toEqual(hatched(EGG_MAP, stageOf(BABY_MAP)));
    // Every opaque pixel of row 19 of the egg is the edge of the shell.
    [...(EGG_MAP[19] as string)].forEach((letter, column) => {
      if (letter !== '.') expect(last[19]?.[column], `column ${column}`).toBe('K');
    });
    // The eyes of the baby, raised from rows 18 to 21 to rows 12 to 15, are not covered.
    expect(last.slice(12, 16)).toEqual(
      reference(stageOf(BABY_MAP), RECIPES.idle[0] as Recipe).slice(18, 22),
    );
  });
});

describe('silhouettes', () => {
  it('E03-REQ-09: every pixel that is not transparent is `K`, and the others stay', () => {
    const grid = ['.LK.', 'CHY.', '....'];

    expect(silhouetteOf(grid)).toEqual(['.KK.', 'KKK.', '....']);
  });

  it.each(STAGES)('E03-REQ-09: that of the sheet of %s has the same shape', (stage) => {
    const sheet = sheetOf(stage);

    expect(silhouetteOf(sheet)).toEqual(silhouette(sheet));
  });
});
