import { SPRITES } from './build.ts';

/** The budget of `public/sprites` (AD-55, E03-REQ-57), in bytes. Both are still allowed. */
export const MAX_PNG_BYTES = 4096;
export const MAX_SPRITES_BYTES = 153_600;

/**
 * One line for each PNG that weighs too much and one more if all the files together do. `sizes` has
 * the bytes on disk of every file of `public/sprites`, by its path from `apps/web`.
 */
export function overweight(sizes: ReadonlyMap<string, number>): readonly string[] {
  const line = (name: string, bytes: number, maximum: number) =>
    `apps/web/${name}: weighs ${bytes} bytes, maximum ${maximum}`;
  const lines = [...sizes]
    .filter(([name, bytes]) => name.endsWith('.png') && bytes > MAX_PNG_BYTES)
    .map(([name, bytes]) => line(name, bytes, MAX_PNG_BYTES));
  const total = [...sizes.values()].reduce((sum, bytes) => sum + bytes, 0);
  if (total > MAX_SPRITES_BYTES) lines.push(line(SPRITES, total, MAX_SPRITES_BYTES));
  return lines;
}
