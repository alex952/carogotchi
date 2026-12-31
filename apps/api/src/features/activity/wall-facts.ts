/** What the Muro reads of the Activity (AD-110). It never writes, and it knows no other module. */
import type { Origin } from '@caromagotchi/contracts/activity';
import type { SICK_TYPE, WallFactType } from '@caromagotchi/contracts/wall';
import type { Store } from '../../store/store';

/** Where an entry is among the others: from the newest and, at the same instant, by `id` (AD-111). */
export interface WallPlace {
  readonly occurredAt: number;
  readonly id: string;
}

export interface WallFact extends WallPlace {
  readonly type: WallFactType;
  readonly actorMemberId: string | null;
  readonly ownerMemberId: string | null;
  readonly carogotchiId: string | null;
  readonly otherCarogotchiId: string | null;
  readonly origin: Origin | null;
  readonly clanDay: string;
  /** As it was saved. Nobody has checked it. */
  readonly payload: unknown;
}

export interface WallRange {
  /** Those that it made or whose Carogotchi was of it. Without it, those of the whole Clan. */
  readonly familyId?: string;
  /** The first instant of the oldest Clan day (D-E08-17). */
  readonly since: number;
  /** Only those that come after it. Null in the first page. */
  readonly after: WallPlace | null;
  readonly limit: number;
}

/**
 * The next ones of the types of `WALL_FACT_TYPES`, each once. One query for the Clan and two for a
 * Family, each by its own index.
 */
export async function listWallFacts(
  _store: Store,
  _range: WallRange,
): Promise<readonly WallFact[]> {
  throw new Error('not implemented');
}

export interface SickFact extends WallPlace {
  readonly type: typeof SICK_TYPE;
  readonly carogotchiId: string;
  readonly ownerMemberId: string;
  readonly clanDay: string;
}

/** Every sickness saved on those Clan days, also those that are over: whoever asks knows which. */
export async function listSickFacts(
  _store: Store,
  _clanDays: readonly string[],
): Promise<readonly SickFact[]> {
  throw new Error('not implemented');
}

/** When that fact happened, whatever its type; null if there is no such one. */
export async function findWallInstant(_store: Store, _id: string): Promise<number | null> {
  throw new Error('not implemented');
}
