/**
 * What the tests of the Species measure on a drawing: peaks, runs, components, lines of shell, holes
 * and crossings, as
 * CONTRACTS-3.3.md and CONTRACTS-3.4.md define them.
 */
import type { Grid } from '../../../../web/scripts/art/index.ts';
import { boundingBox } from './support';

/** `[row, column]`. */
export type Pixel = readonly [number, number];

/** Every pixel with one of those letters, row by row. */
export const pixelsOf = (grid: Grid, letters: string): Pixel[] =>
  grid.flatMap((line, row) =>
    [...line].flatMap((letter, column): Pixel[] =>
      letters.includes(letter) ? [[row, column]] : [],
    ),
  );

/** Every letter of those grids but the transparent one, in alphabetical order. */
export const lettersOf = (...grids: readonly Grid[]): string[] =>
  [...new Set(grids.flatMap((grid) => [...grid.join('')]))].filter((l) => l !== '.').sort();

/** Groups of pixels that touch by a side or by a corner. */
export function components(pixels: readonly Pixel[]): Pixel[][] {
  const left = new Map(pixels.map((pixel) => [pixel.join(), pixel]));
  const found: Pixel[][] = [];
  for (const [key, first] of left) {
    left.delete(key);
    const group = [first];
    // The group grows while it is walked.
    for (const [row, column] of group) {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const next = `${row + dr},${column + dc}`;
          const pixel = left.get(next);
          if (!pixel) continue;
          left.delete(next);
          group.push(pixel);
        }
      }
    }
    found.push(group);
  }
  return found;
}

/** Those that share a side with a pixel of one of those letters. */
export const besides = (grid: Grid, pixels: readonly Pixel[], letters: string): Pixel[] =>
  pixels.filter(([row, column]) =>
    [
      grid[row - 1]?.[column],
      grid[row + 1]?.[column],
      grid[row]?.[column - 1],
      grid[row]?.[column + 1],
    ].some((next) => next !== undefined && letters.includes(next)),
  );

/** `K` pixels that the outline of rule 3 does not ask for: no transparent neighbour and no edge. */
export const innerInk = (grid: Grid): Pixel[] =>
  pixelsOf(grid, 'K').filter(([row, column]) =>
    [
      grid[row - 1]?.[column],
      grid[row + 1]?.[column],
      grid[row]?.[column - 1],
      grid[row]?.[column + 1],
    ].every((next) => next !== undefined && next !== '.'),
  );

/** How many runs of opaque pixels, or of those letters, a row has. */
export const runs = (line: string, letters?: string): number =>
  line.match(new RegExp(letters ? `[${letters}]+` : '[^.]+', 'g'))?.length ?? 0;

/**
 * Peaks of the outline seen from above: in the first opaque row of each column of the box, the runs
 * of equal height that are higher than what is on both sides. Outside the box counts as lower.
 */
export function peaks(body: Grid): number {
  const { left, right } = boundingBox(body);
  const tops = Array.from({ length: right - left + 1 }, (_, at) => {
    const row = body.findIndex((line) => line[left + at] !== '.');
    return row < 0 ? Number.POSITIVE_INFINITY : row;
  });
  const levels = tops.filter((top, at) => top !== tops[at - 1]);
  return levels.filter(
    (top, at) =>
      top < (levels[at - 1] ?? Number.POSITIVE_INFINITY) &&
      top < (levels[at + 1] ?? Number.POSITIVE_INFINITY),
  ).length;
}

/**
 * Lines of shell: the most runs of `R` or `K` that some row or column has one after another, each
 * separated from the next by `P` only.
 */
export function shellLines(body: Grid): number {
  const columns = [...(body[0] ?? '')].map((_, column) =>
    body.map((line) => line[column]).join(''),
  );
  return Math.max(
    0,
    ...[...body, ...columns].flatMap((line) =>
      (line.match(/[RK]+(?:P+[RK]+)*/g) ?? []).map((chain) => runs(chain, 'RK')),
    ),
  );
}

/**
 * Holes of the drawing (CONTRACTS-3.4.md, «Handle»): groups of transparent pixels, joined by their
 * sides, from which the outside of the drawing cannot be reached by sides.
 */
export function enclosed(grid: Grid): Pixel[][] {
  const left = new Map(pixelsOf(grid, '.').map((pixel) => [pixel.join(), pixel]));
  const found: Pixel[][] = [];
  for (const [key, first] of left) {
    left.delete(key);
    const group = [first];
    let outside = false;
    // The group grows while it is walked.
    for (const [row, column] of group) {
      for (const [r, c] of [
        [row - 1, column],
        [row + 1, column],
        [row, column - 1],
        [row, column + 1],
      ] as const) {
        if (grid[r]?.[c] === undefined) outside = true;
        const pixel = left.get(`${r},${c}`);
        if (!pixel) continue;
        left.delete(`${r},${c}`);
        group.push(pixel);
      }
    }
    if (!outside) found.push(group);
  }
  return found;
}

/** How many times the order of `H` and `V` changes from one line with an order to the next one. */
function changes(lines: readonly string[]): number {
  const orders = lines.flatMap((line) => {
    if (!line.includes('H') || !line.includes('V')) return [];
    if (line.lastIndexOf('H') < line.indexOf('V')) return ['HV'];
    return line.lastIndexOf('V') < line.indexOf('H') ? ['VH'] : [];
  });
  return orders.filter((order, at) => at > 0 && order !== orders[at - 1]).length;
}

/** «Crossings» of CONTRACTS-3.4.md: the greater of those across and those down. */
export function crossings(body: Grid): number {
  const columns = [...(body[0] ?? '')].map((_, column) =>
    body.map((line) => line[column]).join(''),
  );
  return Math.max(changes(columns), changes(body));
}
