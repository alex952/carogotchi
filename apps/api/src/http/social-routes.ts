import {
  emoteRequestSchema,
  giftRequestSchema,
  helpRequestSchema,
  visitRequestSchema,
} from '@caromagotchi/contracts/interactions';
import type { People } from '../features/care/command-parts';
import { loadClanCarogotchi } from '../features/care/resources';
import { readClan } from '../features/social/clan';
import { emote } from '../features/social/emote';
import { gift } from '../features/social/gift';
import { help } from '../features/social/help';
import { readPage } from '../features/social/page';
import { visit } from '../features/social/visit';
import type { Call, Route } from './pipeline';
import { judged, memberOf, ownerOf, route } from './route-parts';

/** What a Member sees of the others and does with their Carogotchis (E06). */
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
];

const peopleOf = ({ actor, resource }: Pick<Call<unknown>, 'actor' | 'resource'>): People => ({
  actor: memberOf(actor),
  owner: ownerOf(resource),
});
