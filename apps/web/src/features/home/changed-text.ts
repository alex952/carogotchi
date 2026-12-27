import { stateChangedDetailsSchema } from '@caromagotchi/contracts/carogotchi';
import { ApiError, isApiError } from '../../app/api-client';

export const ALREADY_WARM = 'Ya está calentito';

const HAS_CHANGED = 'Ha cambiado. Mira otra vez';

/** What to say when the server refused a command because things are no longer as they were seen. */
export function changedText(error: unknown): string {
  if (!(error instanceof ApiError) || !isApiError(error, 'state_changed')) return HAS_CHANGED;
  const details = stateChangedDetailsSchema.safeParse(error.details);
  switch (details.data?.reason) {
    case 'already_adopted':
      return 'Ya tienes tu huevo';
    case 'not_needed':
    case 'cooling':
      return ALREADY_WARM;
    case 'not_egg':
      return '¡Ya ha nacido!';
    default:
      return HAS_CHANGED;
  }
}
