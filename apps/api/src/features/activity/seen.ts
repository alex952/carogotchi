/**
 * What others have done to those of a Member since they last said «¡Vale!», and that mark (AD-113). It
 * knows no other module, and nobody else writes `activity_seen`.
 */
import { WHILE_AWAY_COUNTS, type WhileAwayType } from '@caromagotchi/contracts/wall';
import { marksFor } from '../../store/read-whole';
import type { Statement, Store } from '../../store/store';
import { readPayload } from './wall-facts';

const INTERACTIONS = Object.keys(WHILE_AWAY_COUNTS);

/** Of somebody else, on a Carogotchi of the Member or, in an egg of friendship, for the Member. */
export interface ReceivedFact {
  readonly seq: number;
  readonly type: WhileAwayType | 'egg.granted';
  /** In an egg, the friend, whoever had the date (AD-105). */
  readonly actorMemberId: string;
  /** Null in an egg. */
  readonly carogotchiId: string | null;
  /** Only in a date: that of the actor. */
  readonly otherCarogotchiId: string | null;
  readonly clanDay: string;
  /** To join an egg to its date, which has the same one. It never goes out. */
  readonly occurredAt: number;
  /** As it was saved. Nobody has checked it. */
  readonly payload: unknown;
}

/** The `seq` up to which the Member has seen; without a row, 0 (D-E08-23). */
export async function readMark(store: Store, memberId: string): Promise<number> {
  const [row] = await store.query<{ last_seen_seq: number }>(
    'SELECT last_seen_seq FROM activity_seen WHERE member_id = ?',
    [memberId],
  );
  return row?.last_seen_seq ?? 0;
}

/**
 * The first `limit` with a `seq` over `after`, in its order: whatever is left over comes next time. One
 * query by `activity_owner_seq`.
 */
export async function listReceivedFacts(
  store: Store,
  memberId: string,
  { after, limit }: { readonly after: number; readonly limit: number },
): Promise<readonly ReceivedFact[]> {
  const rows = await store.query<{
    seq: number;
    type: ReceivedFact['type'];
    actor_member_id: string;
    carogotchi_id: string | null;
    other_carogotchi_id: string | null;
    clan_day: string;
    occurred_at: number;
    payload: string;
  }>(
    // What time does has no actor, and `<>` leaves out a null too.
    `SELECT a.seq, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id, a.clan_day,
       a.occurred_at, a.payload
     FROM activity a
     WHERE a.owner_member_id = ? AND a.seq > ? AND a.actor_member_id <> ?
       AND (a.type IN (${marksFor(INTERACTIONS)})
         OR (a.type = 'egg.granted' AND a.origin = 'friendship'))
     ORDER BY a.seq
     LIMIT ?`,
    [memberId, after, memberId, ...INTERACTIONS, limit],
  );
  return rows.map((row) => ({
    seq: row.seq,
    type: row.type,
    actorMemberId: row.actor_member_id,
    carogotchiId: row.carogotchi_id,
    otherCarogotchiId: row.other_carogotchi_id,
    clanDay: row.clan_day,
    occurredAt: row.occurred_at,
    payload: readPayload(row.payload),
  }));
}

/** The highest `seq` of the whole Activity; 0 while nothing has happened. */
export async function lastSeq(store: Store): Promise<number> {
  const [row] = await store.query<{ last: number }>(
    'SELECT COALESCE(MAX(seq), 0) AS last FROM activity',
  );
  return row?.last ?? 0;
}

/** Two statements for one batch: the row if there is none, and then the mark, only if it goes up. */
export function advanceMark(memberId: string, upToSeq: number): readonly Statement[] {
  return [
    {
      sql: `INSERT INTO activity_seen (member_id, last_seen_seq) VALUES (?, 0)
            ON CONFLICT (member_id) DO NOTHING`,
      params: [memberId],
    },
    {
      // The condition is judged inside the batch: of two devices at once, the higher one stays.
      sql: 'UPDATE activity_seen SET last_seen_seq = ? WHERE member_id = ? AND last_seen_seq < ?',
      params: [upToSeq, memberId, upToSeq],
    },
  ];
}
