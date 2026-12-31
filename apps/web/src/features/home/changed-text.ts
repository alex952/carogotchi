import {
  type CareAction,
  type StateChangedReason,
  stateChangedDetailsSchema,
} from '@caromagotchi/contracts/carogotchi';
import { ApiError, isApiError } from '../../app/api-client';
import { DAILY_LIMIT } from '../../app/notice';

const ALREADY_WARM = 'Ya está calentito';
export const IS_ASLEEP = 'Está dormido';
export const IS_RESTING = 'Está descansando';
export const ONLY_ADULTS_REST = 'Solo descansan los adultos';

export const HAS_CHANGED = 'Ha cambiado. Mira otra vez';

/** What is said of an accepted care. In Casa, all but «Curar» only when nothing moves. */
export const RESULTS: Record<CareAction, string> = {
  feed: 'Ha comido',
  clean: 'Está limpio',
  play: 'Ha jugado',
  sleep: 'A dormir',
  wake: '¡Arriba!',
  warm: 'Más calentito',
  heal: '¡Ya está bien!',
};

/** Why a key cannot be used, both when it says so and when the server refuses its command. */
const REFUSALS: Record<CareAction, Partial<Record<StateChangedReason, string>>> = {
  warm: { resting: IS_RESTING, not_needed: ALREADY_WARM, cooling: ALREADY_WARM },
  feed: { resting: IS_RESTING, not_needed: 'No tiene hambre', asleep: IS_ASLEEP },
  clean: { resting: IS_RESTING, not_needed: 'Ya está limpio', asleep: IS_ASLEEP },
  play: {
    resting: IS_RESTING,
    not_needed: 'No quiere jugar más',
    too_tired: 'Está cansado',
    sick: 'Está malito. ¡Cúralo!',
    asleep: IS_ASLEEP,
  },
  sleep: { resting: IS_RESTING, not_needed: 'No tiene sueño', asleep: IS_ASLEEP },
  wake: { resting: IS_RESTING, awake: 'Ya está despierto' },
  heal: { resting: IS_RESTING, not_sick: 'Está sano' },
};

export const refusalText = (
  action: CareAction,
  reason: StateChangedReason | 'ok' | undefined,
): string | undefined => (reason && reason !== 'ok' ? REFUSALS[action][reason] : undefined);

/** Why the server refused a command with `state_changed`, when the answer says it. */
export const refusalReason = (error: unknown): StateChangedReason | undefined =>
  error instanceof ApiError && isApiError(error, 'state_changed')
    ? stateChangedDetailsSchema.safeParse(error.details).data?.reason
    : undefined;

/** What to say when the server refused a command because things are no longer as they were seen. */
export function changedText(error: unknown, action?: CareAction): string {
  const reason = refusalReason(error);
  const ofKey = action && refusalText(action, reason);
  if (ofKey) return ofKey;
  switch (reason) {
    case 'no_item':
      return 'Ya no te queda';
    case 'already_adopted':
      return 'Ya tienes tu huevo';
    case 'not_needed':
    case 'cooling':
      return ALREADY_WARM;
    case 'not_egg':
      return '¡Ya ha nacido!';
    case 'not_baby':
      return '¡Ya ha crecido!';
    case 'resting':
      return IS_RESTING;
    case 'not_adult':
      return ONLY_ADULTS_REST;
    case 'last_at_home':
      return 'Tiene que quedar uno en casa';
    case 'not_resting':
      return 'Ya está en casa';
    case 'home_full':
      return 'No caben más en casa';
    default:
      return HAS_CHANGED;
  }
}

/**
 * What to say of a command that the server refused, or nothing if the same request is worth another
 * try. One `withItem` can come from a page older than the content of the server (D-E04-39).
 */
export function refusedText(
  error: unknown,
  action?: CareAction,
  withItem = false,
): string | undefined {
  if (isApiError(error, 'daily_limit_reached')) return DAILY_LIMIT;
  if (isApiError(error, 'state_changed', 'not_found')) return changedText(error, action);
  return withItem && isApiError(error, 'validation_failed') ? HAS_CHANGED : undefined;
}
