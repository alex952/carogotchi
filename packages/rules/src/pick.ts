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
export function pick<T>(_entries: readonly Weighted<T>[], _seed: number): T {
  throw new Error('not implemented');
}

/** The seed of the next draw of the same request: `(seed × 1664525 + 1013904223) mod 2^32`. */
export function nextSeed(_seed: number): number {
  throw new Error('not implemented');
}
