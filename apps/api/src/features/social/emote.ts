/** An Emote: one of six, for the Carogotchi of another, five times a day (AD-94, AD-99). */
import { findEmote } from '@caromagotchi/content/data';
import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import type { EmoteRequest, EmoteResponse } from '@caromagotchi/contracts/interactions';
import { newFact } from '../activity/facts';
import { ApiError } from '../api-error';
import { type JudgedCarogotchi, type People, type Services, save } from '../care/command-parts';
import { lookAtRelative } from '../care/relative';
import { interactionsOf, nextUse } from './interactions';

/**
 * In this order: whose screen it is, whether the Emote is in use and whether the Member has any left
 * today. It changes nothing of the Carogotchi, and also goes to an egg and to one that is asleep.
 */
export async function emote(
  services: Services,
  people: People,
  judged: JudgedCarogotchi,
  { memberId, emoteId }: EmoteRequest,
): Promise<EmoteResponse> {
  const { actor, owner } = people;
  // As in `adopt`: another tab entered with another profile.
  if (memberId !== actor.memberId) throw new ApiError('forbidden');
  if (findEmote(emoteId)?.retired !== false) {
    throw new ApiError('validation_failed', {
      fields: ['emoteId'],
    } satisfies ValidationFailedDetails);
  }

  const look = await lookAtRelative(services, judged, people);
  const { use, used } = await nextUse(services, actor.memberId, 'emote');

  const body = { serverNow: services.now, interactions: interactionsOf(used, look.helps) };
  await save(services, actor, use, 200, body, {
    // Without that of its version: one that goes to rest meanwhile gets it too (race 16).
    guards: [{ name: 'memberActive', memberId: owner.memberId }],
    statements: [],
    facts: [newFact({ ...look.fact, type: 'interaction.emote', payload: { emoteId } })],
  });
  return body;
}
