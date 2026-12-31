/**
 * What others have done to those of a Member since they last said «¡Vale!», and that mark (AD-113). It
 * knows no other module, and nobody else writes `activity_seen`.
 */
import type { WhileAwayType } from '@caromagotchi/contracts/wall';
import type { Statement, Store } from '../../store/store';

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
export async function readMark(_store: Store, _memberId: string): Promise<number> {
  throw new Error('not implemented');
}

/**
 * The first `limit` with a `seq` over `after`, in its order: whatever is left over comes next time. One
 * query by `activity_owner_seq`.
 */
export async function listReceivedFacts(
  _store: Store,
  _memberId: string,
  _range: { readonly after: number; readonly limit: number },
): Promise<readonly ReceivedFact[]> {
  throw new Error('not implemented');
}

/** The highest `seq` of the whole Activity; 0 while nothing has happened. */
export async function lastSeq(_store: Store): Promise<number> {
  throw new Error('not implemented');
}

/** Two statements for one batch: the row if there is none, and then the mark, only if it goes up. */
export function advanceMark(_memberId: string, _upToSeq: number): readonly Statement[] {
  throw new Error('not implemented');
}
