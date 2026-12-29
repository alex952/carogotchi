/** What the web says of the eggs that are granted, and of the house that they go to (story 5.2). */
import {
  type CarogotchiView,
  type StateChangedReason,
  stateChangedDetailsSchema,
} from '@caromagotchi/contracts/carogotchi';
import type { Granted } from '@caromagotchi/contracts/items';
import { ApiError, isApiError } from '../../app/api-client';
import { DAILY_LIMIT } from '../../app/notice';
import { HAS_CHANGED } from './changed-text';
import type { Known } from './freshness';

export type GrantedEgg = Extract<Granted, { kind: 'egg' }>;

/** The egg among what a command has given. A command gives at most one. */
export const eggOf = (granted: readonly Granted[] = []): GrantedEgg | undefined =>
  granted.find((entry): entry is GrantedEgg => entry.kind === 'egg');

/** Why it was won. Nothing for a reason that this web does not know. */
export function becauseOf(reason: string): string | undefined {
  if (reason === 'streak') return 'Por tu racha';
  return reason === 'evolve' ? 'Por crecer' : undefined;
}

export const ALREADY_CLAIMED = 'Ya lo has traído';
export const EGG_AT_HOME = 'El huevo ya está en casa';

/** What `Known` has and what a list says. */
type Home = Pick<Known, 'homeMax'> & { readonly carogotchis: readonly CarogotchiView[] };

const atHomeOf = ({ carogotchis }: Home) => carogotchis.filter(({ resting }) => !resting);

/** While no list has said how many fit, it is not full, and the server decides. */
export const isHomeFull = (known: Home | undefined): boolean =>
  !!known?.homeMax && atHomeOf(known).length >= known.homeMax;

/** A full house, when an egg wants in: whether one can be sent to rest to make room. */
export function fullHomeText(known: Home | undefined): string {
  const grown = known ? atHomeOf(known).filter(({ egg }) => !egg) : [];
  return grown.length >= 2 && grown.some(({ stage }) => stage === 'adult')
    ? 'No caben más en casa. Manda uno a descansar.'
    : 'No caben más en casa. Espera a que crezcan.';
}

/** Why a `claim` was refused, when the answer says it. */
export const refusalReason = (error: unknown): StateChangedReason | undefined =>
  error instanceof ApiError && isApiError(error, 'state_changed')
    ? stateChangedDetailsSchema.safeParse(error.details).data?.reason
    : undefined;

/** What to say of a refused `claim`, or nothing if the same request is worth another try. */
export function claimRefusal(error: unknown, known: Home | undefined): string | undefined {
  if (isApiError(error, 'daily_limit_reached')) return DAILY_LIMIT;
  if (!isApiError(error, 'state_changed', 'not_found')) return undefined;
  const reason = refusalReason(error);
  if (reason === 'home_full') return fullHomeText(known);
  return reason === 'already_claimed' ? ALREADY_CLAIMED : HAS_CHANGED;
}
