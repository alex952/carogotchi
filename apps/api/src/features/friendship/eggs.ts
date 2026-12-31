/** The eggs that a pair of two Families wins with its dates (AD-103, AD-104). */
import type { DateResponse } from '@caromagotchi/contracts/interactions';
import type { NewFact, Statement, Store } from '../../store/store';
import type { Owner } from '../care/transition-facts';

/** One of the two owners of a pair, with theirs. */
export interface OwnerOfPair {
  readonly member: Owner;
  readonly carogotchiId: string;
}

export interface Milestone {
  readonly friendshipId: string;
  /** 1 for the first one of the pair. */
  readonly number: number;
  /** Who had the date: their egg goes first in everything, the seed included. */
  readonly actor: OwnerOfPair;
  readonly other: OwnerOfPair;
  /** That of the request. */
  readonly seed: number;
  readonly now: number;
  /** That of the other facts of the date. */
  readonly occurredAt: number;
}

export interface MilestoneEggs {
  /** Both rows of `grants`, that of `actor` first, and both facts in the same order. */
  readonly statements: readonly Statement[];
  readonly facts: readonly NewFact[];
  /** Only that of `actor`: they are not told of the other one. */
  readonly granted: DateResponse['granted'];
}

/** An egg that waits for each of the two owners, whether or not there is room at home. */
export async function milestoneEggs(_store: Store, _milestone: Milestone): Promise<MilestoneEggs> {
  throw new Error('not implemented');
}
