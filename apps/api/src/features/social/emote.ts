/** An Emote: one of six, for the Carogotchi of another, five times a day (AD-94, AD-99). */
import type { EmoteRequest, EmoteResponse } from '@caromagotchi/contracts/interactions';
import type { JudgedCarogotchi, People, Services } from '../care/command-parts';

/**
 * In this order: whose screen it is, whether the Emote is in use and whether the Member has any left
 * today. It changes nothing of the Carogotchi, and also goes to an egg and to one that is asleep.
 */
export async function emote(
  _services: Services,
  _people: People,
  _judged: JudgedCarogotchi,
  _request: EmoteRequest,
): Promise<EmoteResponse> {
  throw new Error('not implemented');
}
