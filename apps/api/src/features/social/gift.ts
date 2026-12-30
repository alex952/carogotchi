/** A gift: what a Member gives of their own to the Carogotchi of another, once a day (AD-93). */
import type { GiftRequest, GiftResponse } from '@caromagotchi/contracts/interactions';
import type { JudgedCarogotchi, People, Services } from '../care/command-parts';

/**
 * In this order: whose screen it is, whether the item is in use, whether the Member has any left,
 * whether it fits the Carogotchi and whether the Member has any gift left today. A refusal saves
 * nothing, and spends neither the item nor the gift.
 */
export async function gift(
  _services: Services,
  _people: People,
  _judged: JudgedCarogotchi,
  _request: GiftRequest,
): Promise<GiftResponse> {
  throw new Error('not implemented');
}
