import type { Weighted } from './pick';

/** A row of a table of `drops.json`. */
export interface DropEntry {
  readonly itemId: string;
  readonly weight: number;
}

/** A table of `drops.json` as `pick` takes it, in its order. */
export function dropEntries(_table: readonly DropEntry[]): Weighted<string>[] {
  throw new Error('not implemented');
}
