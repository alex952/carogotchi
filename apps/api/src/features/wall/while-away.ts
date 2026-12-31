/** «Mientras no estabas». As the Muro, it puts together what other modules read (AD-117). */
import type { MarkSeenRequest, PersonRow, WhileAwayResponse } from '@caromagotchi/contracts/wall';
import type { ReceivedFact } from '../activity/seen';
import type { Services } from '../care/command-parts';
import type { ClanCarogotchi } from '../care/queries';
import type { Owner } from '../care/transition-facts';

/** What the facts say by themselves: the names, the eggs that still wait and the uses are read apart. */
export interface WhileAwaySummary extends Pick<WhileAwayResponse, 'upToSeq' | 'more' | 'dates'> {
  readonly people: readonly (Omit<PersonRow, 'member'> & { readonly memberId: string })[];
  /** Those whose date is among the facts, by `friendshipEggKey` and in the order of their facts. */
  readonly eggs: readonly {
    readonly key: string;
    readonly ownCarogotchiId: string;
    readonly otherCarogotchiId: string;
  }[];
  /** The ids of those that somebody gave something to. */
  readonly gifted: ReadonlySet<string>;
}

/**
 * Pure. `facts` are those of `listReceivedFacts` over `mark`, in their order, and `visible` those of
 * `listClanCarogotchis`, in theirs.
 */
export function summariseWhileAway(
  _facts: readonly ReceivedFact[],
  _visible: readonly ClanCarogotchi[],
  _memberId: string,
  _mark: number,
): WhileAwaySummary {
  throw new Error('not implemented');
}

/** For `reader`, about their own. It never writes. */
export async function readWhileAway(
  _services: Services,
  _reader: Owner,
): Promise<WhileAwayResponse> {
  throw new Error('not implemented');
}

/** Moves the mark of `actor` up to there, or leaves it if it is already further. */
export async function markSeen(
  _services: Services,
  _actor: Owner,
  _request: MarkSeenRequest,
): Promise<Record<string, never>> {
  throw new Error('not implemented');
}
