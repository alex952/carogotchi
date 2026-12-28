import type { Weighted } from './pick';

/** A row of a table of `drops.json`. */
export interface DropEntry {
  readonly itemId: string;
  readonly weight: number;
}

/** A table of `drops.json` as `pick` takes it, in its order. */
export function dropEntries(table: readonly DropEntry[]): Weighted<string>[] {
  return table.map(({ itemId, weight }) => ({ value: itemId, weight }));
}
