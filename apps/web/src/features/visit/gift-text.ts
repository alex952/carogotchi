/** What «Visita» says of a gift. */
import type { Item } from '@caromagotchi/content/items-schema';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { HelpState } from '@caromagotchi/contracts/interactions';
import { HAS_CHANGED } from '../home/changed-text';
import { ALREADY_CURED } from './help-text';

export const GIFT_SENT = 'Regalo enviado';
export const NONE_LEFT = 'Ya no te queda';

const IS_ASLEEP = 'Está dormido';
const NOT_HUNGRY = 'No tiene hambre';
const IS_HEALTHY = 'Está sano';
const IS_EGG = 'Es un huevo';

/** The segments of a full meter. */
const FULL = 5;

/**
 * Why that item cannot be given now, from what is on the screen; nothing if it can. `feeding` is what a
 * help would get: food stops where a help does, before the meter is full (D-E06-93). It is not enough
 * by itself, because it accepts to feed one that is sick and full.
 */
export function giftReason(
  { kind }: Item,
  { asleep, wellbeing, meters }: Pick<CarogotchiView, 'asleep' | 'wellbeing' | 'meters'>,
  feeding: HelpState | undefined,
): string | undefined {
  if (kind === 'food') {
    if (asleep) return IS_ASLEEP;
    return meters.food >= FULL || feeding === 'not_needed' ? NOT_HUNGRY : undefined;
  }
  return kind === 'medicine' && wellbeing !== 'sick' ? IS_HEALTHY : undefined;
}

/**
 * Why the server refused a gift. `wasSick` is what the screen showed when it was sent: then somebody
 * else has healed it first (D-E06-77).
 */
export function giftRefusal(reason: string | undefined, wasSick: boolean): string {
  if (reason === 'no_item') return NONE_LEFT;
  if (reason === 'not_needed') return NOT_HUNGRY;
  if (reason === 'asleep') return IS_ASLEEP;
  if (reason === 'egg') return IS_EGG;
  if (reason === 'not_sick') return wasSick ? ALREADY_CURED : IS_HEALTHY;
  return HAS_CHANGED;
}
