/** What other modules read of the Carogotchis (AD-46). It never writes. */
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { Transition } from '@caromagotchi/rules/care';
import type { Store } from '../../store/store';

export interface CarogotchiReading {
  /** As it is at `now`. Without `actions`, which are only for its owner. */
  readonly carogotchi: CarogotchiView;
  /**
   * What time has done since the last command and no command has saved yet, in order of
   * `occurredAt`. Their `transitionId` is the id that the stored fact will have, so whoever shows
   * facts can join both without repeating any.
   */
  readonly pendingTransitions: readonly Transition[];
}

/** Those of an active Member, from the oldest to the newest; none if they are retired. */
export async function listCarogotchisOf(
  _store: Store,
  _memberId: string,
  _now: number,
): Promise<readonly CarogotchiReading[]> {
  throw new Error('Contract step of story 2.3: not implemented');
}

/** `null` if there is no such one, or its owner is retired. */
export async function readCarogotchi(
  _store: Store,
  _id: string,
  _now: number,
): Promise<CarogotchiReading | null> {
  throw new Error('Contract step of story 2.3: not implemented');
}
