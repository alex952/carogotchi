/**
 * The rules of a date and of the friendship that it feeds (AD-100 to AD-103). As those of `care.ts`:
 * pure, over integers, and no function changes the state that it receives.
 */
import type { CareRules, CareState, Wellbeing } from './care';

/** `friendship.json` of the content. */
export interface FriendshipRules {
  /** The points of a date, by whether the one that is visited is well. */
  pointsWell: number;
  pointsUnwell: number;
  pointsPerLevel: number;
  maxLevel: number;
  firstEggAt: number;
  eggEvery: number;
  /** What a date adds to each of the two, up to the cap of what a relative does. */
  dateHappiness: number;
}

/** Why there is no date, in the order in which the reasons are checked. */
export type DateRefusal = 'own_unavailable' | 'egg' | 'asleep';

export type DateResult =
  | { ok: true; own: CareState; partner: CareState; points: number }
  | { ok: false; reason: DateRefusal };

/** What a date gives, by how the one that is visited was before it. Never 0. */
export function datePoints(_partner: Wellbeing, _rules: FriendshipRules): number {
  throw new Error('not implemented');
}

/** The hearts of a pair. */
export function levelOf(_points: number, _rules: FriendshipRules): number {
  throw new Error('not implemented');
}

/** How many times a pair with these points has reached an egg. */
export function milestonesReached(_points: number, _rules: FriendshipRules): number {
  throw new Error('not implemented');
}

/** The points of the next egg, always more than `points`. */
export function nextEggAt(_points: number, _rules: FriendshipRules): number {
  throw new Error('not implemented');
}

/**
 * One date, for two states already advanced to the same instant. `own` is that of whoever visits.
 * Both gain happiness, and neither meter is ever filled (D-E07-12). It costs no energy, heals nobody
 * and makes no transition.
 */
export function applyDate(
  _own: CareState,
  _partner: CareState,
  _care: CareRules,
  _rules: FriendshipRules,
): DateResult {
  throw new Error('not implemented');
}
