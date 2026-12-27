/** What other modules read of the Carogotchis (AD-46). It never writes. */
import type { CarogotchiView, MemberCarogotchis } from '@caromagotchi/contracts/carogotchi';
import type { Transition } from '@caromagotchi/rules/care';
import type { Store } from '../../store/store';
import { ApiError } from '../api-error';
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

/** What `metrics` may know of a Carogotchi. Without its name, which no figure needs. */
export interface CarogotchiForMetrics {
  readonly id: string;
  readonly ownerId: string;
  /** Null in an egg. Retiring its owner does not move it. */
  readonly hatchedAt: number | null;
  /** Those up to `until` that no command has saved yet, in order of `occurredAt`. */
  readonly pendingTransitions: readonly Transition[];
}

/**
 * Every Carogotchi of those Members, also if they are retired now: the only exception to the filter
 * of AD-46, and only for `metrics`. It has no limit per Member, because none may be left out.
 *
 * `until` is the end of a closed week, and the Members are those active then. None of them can
 * have a retirement open since before `until`, so nothing is advanced past a `retired_at`.
 */
export async function listCarogotchisForMetrics(
  _store: Store,
  _memberIds: readonly string[],
  _until: number,
): Promise<readonly CarogotchiForMetrics[]> {
  // Contract step of story 2.6.
  throw new ApiError('internal');
}

function readingOf(carogotchi: Carogotchi, now: number): CarogotchiReading {
  const advanced = advanceTo(carogotchi, now);
  return {
    carogotchi: viewOf(carogotchi, advanced),
    pendingTransitions: advanced.transitions,
  };
}
