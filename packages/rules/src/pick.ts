/**
 * Every draw of the game (AD-63). The chance arrives as a seed, an unsigned integer of 32 bits, so
 * that the same request always draws the same.
 */

export interface Weighted<T> {
  readonly value: T;
  /** A positive integer. */
  readonly weight: number;
}

/**
 * The `value` of the first entry whose accumulated weight is over `seed` modulo the sum of the
 * weights. It throws if there are no entries.
 */
export function pick<T>(entries: readonly Weighted<T>[], seed: number): T {
  let left = seed % entries.reduce((sum, { weight }) => sum + weight, 0);
  for (const { value, weight } of entries) {
    if (left < weight) return value;
    left -= weight;
  }
  throw new Error('Nothing to pick from');
}

/** The seed of the next draw of the same request: `(seed × 1664525 + 1013904223) mod 2^32`. */
export function nextSeed(seed: number): number {
  // The product of integers of 32 bits, modulo 2^32: exact whatever the figures.
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}
