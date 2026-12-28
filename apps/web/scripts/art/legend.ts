import type { Grid } from './types.ts';

/** One letter per palette index, in the order of the PLTE chunk. `.` is transparent. */
export const LEGEND = '.KNTMCPRBGYLFSEHV';

/** RGB of each letter, in the same order. */
export const PALETTE: readonly number[] = [
  0x000000, 0x2b2233, 0x4a3b5c, 0x6e6072, 0xc9bdb8, 0xfff4e0, 0xf3dfc1, 0xe4685d, 0xa8392f,
  0xf29e4c, 0xffd35c, 0x6bbf59, 0x2f6b45, 0x7ec8e3, 0x2d6a9f, 0xf4a6c0, 0x7b4fa6,
];

/** The side of a frame. */
export const SIDE = 32;

export const emptyGrid = (width: number, height: number): Grid =>
  Array.from({ length: height }, () => '.'.repeat(width));

export const pixelAt = (grid: Grid, row: number, column: number): string =>
  grid[row]?.[column] ?? '.';

/** A new grid of the same size with what `of` gives for each pixel. */
export const mapGrid = (
  grid: Grid,
  of: (pixel: string, row: number, column: number) => string,
): Grid =>
  grid.map((line, row) => Array.from(line, (pixel, column) => of(pixel, row, column)).join(''));

/** Whether a neighbour up, down, left or right is transparent, or the grid ends there. */
export const isAtEdge = (grid: Grid, row: number, column: number): boolean =>
  pixelAt(grid, row - 1, column) === '.' ||
  pixelAt(grid, row + 1, column) === '.' ||
  pixelAt(grid, row, column - 1) === '.' ||
  pixelAt(grid, row, column + 1) === '.';
