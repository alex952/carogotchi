import {
  type RankingResponse,
  WALL_PAGE,
  type WallResponse,
  type WallScope,
} from '@caromagotchi/contracts/wall';

/** The segments of the screen. The ranking is no `scope` of the Muro, and has a route of its own (R403). */
export type WallSegment = WallScope | 'ranking';

/** What a segment has loaded, in one or more pages. */
export type WallList = Pick<WallResponse, 'serverNow' | 'today' | 'entries' | 'nextCursor'>;

/** What the Muro of a Member keeps while the page is open. The screen changes it. */
export interface WallMemory {
  segment: WallSegment;
  readonly lists: Partial<Record<WallScope, WallList>>;
  /** The last answer, whole: it stays until another one takes its place (R410). */
  ranking?: RankingResponse;
  /** Where the page was in each segment. */
  readonly scrolls: Record<WallSegment, number>;
  /** The entry that opened the last visit. */
  opened?: string;
}

export const newWallMemory = (): WallMemory => ({
  segment: 'family',
  lists: {},
  scrolls: { family: 0, clan: 0, ranking: 0 },
});

/**
 * The first page read again, over what was loaded: all of it and then those that came after the
 * deepest entry that both have, with the cursor of before. If they have none in common there may be a
 * gap between them, and the page takes the place of everything (R308). So it does when it is all that
 * there is, or when it goes further down than the only page there was: what it lacks is a sickness that
 * is over (R326).
 */
export function mergeFirstPage(shown: WallList | undefined, fresh: WallList): WallList {
  const ids = new Set(fresh.entries.map(({ id }) => id));
  const deepest = shown?.entries.findLastIndex(({ id }) => ids.has(id)) ?? -1;
  if (!shown || deepest < 0 || fresh.nextCursor === null) return fresh;
  const last = fresh.entries.at(-1)?.id;
  const goesFurther = !shown.entries.some(({ id }) => id === last);
  if (goesFurther && shown.entries.length <= WALL_PAGE) return fresh;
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
