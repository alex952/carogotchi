import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import {
  type DateRequest,
  dateRequestSchema,
  emoteRequestSchema,
  giftRequestSchema,
  helpRequestSchema,
  visitRequestSchema,
} from '@caromagotchi/contracts/interactions';
import { type JudgedCarogotchi, type People, requireProfile } from '../features/care/command-parts';
import { loadClanCarogotchi } from '../features/care/resources';
import { date } from '../features/friendship/date';
import { readClan } from '../features/social/clan';
import { emote } from '../features/social/emote';
import { gift } from '../features/social/gift';
import { help } from '../features/social/help';
import { readPage } from '../features/social/page';
import { visit } from '../features/social/visit';
import { ApiError } from './errors';
import type { Call, Route } from './pipeline';
import { denialReason } from './policy';
import { judged, memberOf, ownerOf, route } from './route-parts';

/** What a Member sees of the others and does with their Carogotchis (E06, E07). */
export const socialRoutes: readonly Route[] = [
  {
    method: 'GET',
    path: '/api/clan',
    action: 'clan.read',
    handler: async (call) => ({ body: await readClan(call, memberOf(call.actor)) }),
  },
  {
    method: 'GET',
    path: '/api/carogotchis/:id',
    action: 'carogotchi.read',
    loadResource: loadClanCarogotchi,
    handler: async (call) => ({
      body: await readPage(call, memberOf(call.actor), judged(call.resource).id),
    }),
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/visit',
    action: 'carogotchi.visit',
    schema: visitRequestSchema,
    loadResource: loadClanCarogotchi,
    handler: async (call) => ({ body: await visit(call, peopleOf(call), judged(call.resource)) }),
  },
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/help',
    action: 'carogotchi.help',
    schema: helpRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await help(call, peopleOf(call), judged(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/gift',
    action: 'carogotchi.gift',
    schema: giftRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await gift(call, peopleOf(call), judged(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/emote',
    action: 'carogotchi.emote',
    schema: emoteRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await emote(call, peopleOf(call), judged(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/date',
    action: 'carogotchi.date',
    schema: dateRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await date(call, peopleOf(call), {
        own: await joining(call),
        visited: judged(call.resource),
      }),
    }),
  }),
];

const peopleOf = ({ actor, resource }: Pick<Call<unknown>, 'actor' | 'resource'>): People => ({
  actor: memberOf(actor),
  owner: ownerOf(resource),
});

/**
 * The one that would go to the date. First, whose screen it is: `forbidden`. Then `carogotchi.joinDate`:
 * one of another is `forbidden`, and one that there is not, or that whoever asks may not see, is
 * `validation_failed` with `withCarogotchiId`, so that nobody learns that it exists (E07-REQ-13).
 */
async function joining({ actor, input, store }: Call<DateRequest>): Promise<JudgedCarogotchi> {
  requireProfile(memberOf(actor), input.memberId);
  const own = await loadClanCarogotchi(store, input.withCarogotchiId);
  const denial = denialReason(actor, 'carogotchi.joinDate', own);
  if (denial === 'not_found') {
    throw new ApiError('validation_failed', {
      fields: ['withCarogotchiId'],
    } satisfies ValidationFailedDetails);
  }
  if (denial) throw new ApiError(denial);
  return judged(own);
}
