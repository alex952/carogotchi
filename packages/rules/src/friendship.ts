/**
 * The rules of a date and of the friendship that it feeds (AD-100 to AD-103). As those of `care.ts`:
 * pure, over integers, and no function changes the state that it receives.
 */
import { type CareRules, type CareState, raisedByRelative, settled, type Wellbeing } from './care';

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
export function datePoints(partner: Wellbeing, rules: FriendshipRules): number {
  return partner === 'well' ? rules.pointsWell : rules.pointsUnwell;
}

/** The hearts of a pair. */
export function levelOf(points: number, rules: FriendshipRules): number {
  return Math.min(rules.maxLevel, Math.floor(points / rules.pointsPerLevel));
}

/** How many times a pair with these points has reached an egg. */
export function milestonesReached(points: number, rules: FriendshipRules): number {
  if (points < rules.firstEggAt) return 0;
  return 1 + Math.floor((points - rules.firstEggAt) / rules.eggEvery);
}

/** The points of the next egg, always more than `points`. */
export function nextEggAt(points: number, rules: FriendshipRules): number {
  return rules.firstEggAt + rules.eggEvery * milestonesReached(points, rules);
}

/**
 * One date, for two states already advanced to the same instant. `own` is that of whoever visits.
 * Both gain happiness, and neither meter is ever filled (D-E07-12). It costs no energy, heals nobody
 * and makes no transition.
 */
export function applyDate(
  own: CareState,
  partner: CareState,
  care: CareRules,
  rules: FriendshipRules,
): DateResult {
  if (!canGo(own)) return { ok: false, reason: 'own_unavailable' };
  if (partner.stage === 'egg') return { ok: false, reason: 'egg' };
  if (partner.asleep) return { ok: false, reason: 'asleep' };
  return {
    ok: true,
    own: cheered(own, care, rules),
    partner: cheered(partner, care, rules),
    points: datePoints(partner.wellbeing, rules),
  };
}

const canGo = ({ restedAt, stage, asleep, wellbeing }: CareState): boolean =>
  restedAt === null && stage !== 'egg' && !asleep && wellbeing !== 'sick';

function cheered(state: CareState, care: CareRules, rules: FriendshipRules): CareState {
  const happiness = raisedByRelative(state.happiness, rules.dateHappiness, care);
  const result = settled({ ...state, happiness }, care);
  if (!result.ok) throw new Error('More happiness is never refused');
  return result.state;
}
