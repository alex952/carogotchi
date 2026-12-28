/** The budget of `public/sprites` (AD-55, E03-REQ-57), in bytes. Both are still allowed. */
export const MAX_PNG_BYTES = 4096;
export const MAX_SPRITES_BYTES = 153_600;

/**
 * One line for each PNG that weighs too much and one more if all the files together do. `sizes` has
 * the bytes on disk of every file of `public/sprites`, by its path from `apps/web`.
 */
export function overweight(_sizes: ReadonlyMap<string, number>): readonly string[] {
  throw new Error('Story 3.2 has yet to write it');
}
