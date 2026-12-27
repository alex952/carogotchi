/** What other modules read of the Carogotchis (AD-46). It never writes. */
import type { CarogotchiView, MemberCarogotchis } from '@caromagotchi/contracts/carogotchi';
import type { Transition } from '@caromagotchi/rules/care';
import type { Store } from '../../store/store';
import {
  advanceTo,
  type Carogotchi,
  findVisibleCarogotchi,
  listVisibleCarogotchis,
  viewOf,
} from './carogotchis';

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
  store: Store,
  memberId: string,
  now: number,
): Promise<readonly CarogotchiReading[]> {
  const found = await listVisibleCarogotchis(store, memberId);
  return found.map((carogotchi) => readingOf(carogotchi, now));
}

/** What anybody of the Clan is told about those of a Member, also about their own. */
export async function listForAnyone(
  store: Store,
  memberId: string,
  now: number,
): Promise<MemberCarogotchis> {
  const found = await listCarogotchisOf(store, memberId, now);
  return { serverNow: now, carogotchis: found.map(({ carogotchi }) => carogotchi) };
}

/** `null` if there is no such one, or its owner is retired. */
export async function readCarogotchi(
  store: Store,
  id: string,
  now: number,
): Promise<CarogotchiReading | null> {
  const found = await findVisibleCarogotchi(store, id);
  return found ? readingOf(found, now) : null;
}

function readingOf(carogotchi: Carogotchi, now: number): CarogotchiReading {
  const advanced = advanceTo(carogotchi, now);
  return {
    carogotchi: viewOf(carogotchi, advanced),
    pendingTransitions: advanced.transitions,
  };
}
