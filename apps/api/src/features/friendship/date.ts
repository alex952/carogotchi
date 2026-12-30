/** A date: one of a Member with that of another, once a day. Only this file writes `friendships` (AD-100). */
import type { DateResponse } from '@caromagotchi/contracts/interactions';
import type { JudgedCarogotchi, People, Services } from '../care/command-parts';

/** The two of a date, as they were judged. */
export interface Pair {
  /** Of whoever visits. */
  readonly own: JudgedCarogotchi;
  readonly visited: JudgedCarogotchi;
}

/**
 * Whose screen it is and whose `own` is have been checked. In this order: whether `own` can go, whether
 * the one that is visited can, and whether the Member has any date left today. A refusal saves nothing.
 */
export async function date(
  _services: Services,
  _people: People,
  _pair: Pair,
): Promise<DateResponse> {
  throw new Error('not implemented');
}
