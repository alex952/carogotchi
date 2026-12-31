import type { WallResponse, WallScope } from '@caromagotchi/contracts/wall';

/** What a segment has loaded, in one or more pages. */
export type WallList = Pick<WallResponse, 'serverNow' | 'today' | 'entries' | 'nextCursor'>;

/** What the Muro of a Member keeps while the page is open. The screen changes it. */
export interface WallMemory {
  segment: WallScope;
  readonly lists: Partial<Record<WallScope, WallList>>;
  /** Where the page was in each segment. */
  readonly scrolls: Record<WallScope, number>;
  /** The entry that opened the last visit. */
  opened?: string;
}

export const newWallMemory = (): WallMemory => ({
  segment: 'family',
  lists: {},
  scrolls: { family: 0, clan: 0 },
});

/**
 * The first page read again, over what was loaded: all of it and then those that came after the
 * deepest entry that both have, with the cursor of before. If they have none in common there may be a
 * gap between them, and the page takes the place of everything (R308).
 */
export function mergeFirstPage(shown: WallList | undefined, fresh: WallList): WallList {
  const ids = new Set(fresh.entries.map(({ id }) => id));
  const deepest = shown?.entries.findLastIndex(({ id }) => ids.has(id)) ?? -1;
  if (!shown || deepest < 0) return fresh;
  return {
    ...fresh,
    entries: [...fresh.entries, ...shown.entries.slice(deepest + 1)],
    nextCursor: shown.nextCursor,
  };
}

/** The page of «Ver más» under what was loaded, without the entries that are already there. */
export function appendPage(shown: WallList, page: WallList): WallList {
  const ids = new Set(shown.entries.map(({ id }) => id));
  // A refresh may have been answered since this page was.
  const { serverNow, today } = page.serverNow < shown.serverNow ? shown : page;
  return {
    serverNow,
    today,
    entries: [...shown.entries, ...page.entries.filter(({ id }) => !ids.has(id))],
    nextCursor: page.nextCursor,
  };
}
