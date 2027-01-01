/** What the Muro reads of the Activity (AD-110). It never writes, and it knows no other module. */
import type { Origin } from '@caromagotchi/contracts/activity';
import { SICK_TYPE, WALL_FACT_TYPES, type WallFactType } from '@caromagotchi/contracts/wall';
import { marksFor } from '../../store/read-whole';
import type { SqlValue, Store } from '../../store/store';

/** Where an entry is among the others: from the newest and, at the same instant, by `id` (AD-111). */
export interface WallPlace {
  readonly occurredAt: number;
  readonly id: string;
}

/** For `sort`: a negative number if `one` goes first. By code unit, as SQL compares the ids. */
export const newestFirst = (one: WallPlace, other: WallPlace): number =>
  other.occurredAt - one.occurredAt || Number(one.id < other.id) - Number(one.id > other.id);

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
export async function listWallFacts(store: Store, range: WallRange): Promise<readonly WallFact[]> {
  const { familyId, limit } = range;
  if (familyId === undefined) return factsWhere(store, range);
  // Two queries and not an `OR`, which would read and sort all that the Family has ever done.
  const halves = await Promise.all([
    factsWhere(store, range, 'a.owner_family_id = ? AND', [familyId]),
    // An egg is only of whoever gets it: that of a friendship has the friend as its actor.
    factsWhere(store, range, "a.actor_family_id = ? AND a.type <> 'egg.granted' AND", [familyId]),
  ]);
  const once = new Map(halves.flat().map((fact) => [fact.id, fact]));
  return [...once.values()].sort(newestFirst).slice(0, limit);
}

interface FactRow {
  id: string;
  type: WallFactType;
  actor_member_id: string | null;
  carogotchi_id: string | null;
  other_carogotchi_id: string | null;
  owner_member_id: string | null;
  origin: Origin | null;
  clan_day: string;
  occurred_at: number;
  payload: string;
}

async function factsWhere(
  store: Store,
  { since, after, limit }: WallRange,
  whose = '',
  whoseParams: readonly SqlValue[] = [],
): Promise<WallFact[]> {
  // The first condition says nothing new: with it, the index is entered at the cursor.
  const further = after
    ? 'AND a.occurred_at <= ? AND (a.occurred_at < ? OR (a.occurred_at = ? AND a.id < ?))'
    : '';
  const rows = await store.query<FactRow>(
    `SELECT a.id, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id,
       a.owner_member_id, a.origin, a.clan_day, a.occurred_at, a.payload
     FROM activity a
     WHERE ${whose} a.type IN (${marksFor(WALL_FACT_TYPES)}) AND a.occurred_at >= ? ${further}
     ORDER BY a.occurred_at DESC, a.id DESC
     LIMIT ?`,
    [
      ...whoseParams,
      ...WALL_FACT_TYPES,
      since,
      ...(after ? [after.occurredAt, after.occurredAt, after.occurredAt, after.id] : []),
      limit,
    ],
  );
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    actorMemberId: row.actor_member_id,
    ownerMemberId: row.owner_member_id,
    carogotchiId: row.carogotchi_id,
    otherCarogotchiId: row.other_carogotchi_id,
    origin: row.origin,
    clanDay: row.clan_day,
    occurredAt: row.occurred_at,
    payload: readPayload(row.payload),
  }));
}

/** `undefined`, which no schema of E08 takes, if it is not JSON: the fact is told without it. */
export function readPayload(saved: string): unknown {
  try {
    return JSON.parse(saved);
  } catch {
    return undefined;
  }
}

export interface SickFact extends WallPlace {
  readonly type: typeof SICK_TYPE;
  readonly carogotchiId: string;
  readonly ownerMemberId: string;
  readonly clanDay: string;
}

/** Every sickness saved on those Clan days, also those that are over: whoever asks knows which. */
export async function listSickFacts(
  store: Store,
  clanDays: readonly string[],
): Promise<readonly SickFact[]> {
  const rows = await store.query<{
    id: string;
    carogotchi_id: string;
    owner_member_id: string;
    clan_day: string;
    occurred_at: number;
  }>(
    `SELECT a.id, a.carogotchi_id, a.owner_member_id, a.clan_day, a.occurred_at
     FROM activity a
     WHERE a.type = ? AND a.clan_day IN (${marksFor(clanDays)})`,
    [SICK_TYPE, ...clanDays],
  );
  return rows.map((row) => ({
    id: row.id,
    type: SICK_TYPE,
    carogotchiId: row.carogotchi_id,
    ownerMemberId: row.owner_member_id,
    clanDay: row.clan_day,
    occurredAt: row.occurred_at,
  }));
}

/** When that fact happened, whatever its type; null if there is no such one. */
export async function findWallInstant(store: Store, id: string): Promise<number | null> {
  const [row] = await store.query<{ occurred_at: number }>(
    'SELECT occurred_at FROM activity WHERE id = ?',
    [id],
  );
  return row?.occurred_at ?? null;
}
