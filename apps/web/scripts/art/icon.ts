/** The icon of the app, in the sizes that a phone asks for: CONTRACTS-9.1.md, R437 and R438. */
import { emptyGrid } from './legend.ts';
import type { Grid } from './types.ts';

interface AppIcon {
  /** From `apps/web`. */
  readonly file: string;
  /** Pixels of the PNG for each one of the drawing. */
  readonly scale: number;
  /** The side of the PNG. */
  readonly size: number;
}

export const APP_ICONS: readonly AppIcon[] = [
  { file: 'public/icons/icon-192.png', scale: 6, size: 192 },
  { file: 'public/icons/icon-512.png', scale: 16, size: 512 },
  { file: 'public/icons/icon-maskable-512.png', scale: 12, size: 512 },
  { file: 'public/icons/apple-touch-icon-180.png', scale: 5, size: 180 },
];

/** Fills what the drawing leaves empty, and the margin: no icon is transparent anywhere. */
const BACKGROUND = 'R';

/** The drawing `scale` times as large, in the middle of a square of `size`. */
export function scaleIcon(grid: Grid, scale: number, size: number): Grid {
  const margin = (size - grid.length * scale) / 2;
  if (!Number.isInteger(margin) || margin < 0) {
    throw new Error(`A drawing of ${grid.length} ×${scale} has no middle in ${size}`);
  }
  const side = '.'.repeat(margin);
  const rows = grid.flatMap((row) => {
    const wide = Array.from(row, (pixel) => pixel.repeat(scale)).join('');
    return Array<string>(scale).fill(side + wide + side);
  });
  const edge = emptyGrid(size, margin);
  return [...edge, ...rows, ...edge].map((row) => row.replaceAll('.', BACKGROUND));
}
