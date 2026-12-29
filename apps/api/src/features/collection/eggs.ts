/** The eggs that are won: which Species comes out, and what granting one saves (AD-73, AD-78). */

import type { EggGrantReason } from '@caromagotchi/contracts/collection';
import type { Granted } from '@caromagotchi/contracts/items';
import type { NewFact, Statement, Store } from '../../store/store';

/** Why an egg that waits was won. That of an adoption is born at home. */
export type EggWinReason = Exclude<EggGrantReason, 'adoption'>;

export interface EggGrantInput {
  /** The owner, who is also who acts. */
  readonly memberId: string;
  readonly familyId: string;
  /** The one that has been cared for or has grown. */
  readonly carogotchiId: string;
  readonly reason: EggWinReason;
  /** The one that is left after the draws of the items: `seed` of `ItemGrants`. */
  readonly seed: number;
  /** That of the request: its Clan day is the one that counts. */
  readonly now: number;
  /** That of the facts of the command. */
  readonly occurredAt: number;
}

export interface EggGrants {
  /** The row of `grants`. */
  readonly statements: readonly Statement[];
  readonly facts: readonly NewFact[];
  readonly granted: readonly Granted[];
}

/**
 * The egg that the Member wins now, or nothing if its key was already granted. If another command
 * grants it before the batch, the unique key refuses the batch and the attempt starts again.
 */
export async function dueEggGrant(_store: Store, _input: EggGrantInput): Promise<EggGrants> {
  throw new Error('not implemented');
}
