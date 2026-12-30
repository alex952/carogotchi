import {
  emoteRequestSchema,
  giftRequestSchema,
  helpRequestSchema,
  visitRequestSchema,
} from '@caromagotchi/contracts/interactions';
import { loadClanCarogotchi } from '../features/care/resources';
import { readClan } from '../features/social/clan';
import { emote } from '../features/social/emote';
import { gift } from '../features/social/gift';
import { help } from '../features/social/help';
import { readPage } from '../features/social/page';
import { visit } from '../features/social/visit';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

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
      body: await readPage(call, memberOf(call.actor), targetOf(call.resource).judged.id),
    }),
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/visit',
    action: 'carogotchi.visit',
    schema: visitRequestSchema,
    loadResource: loadClanCarogotchi,
    handler: async (call) => {
      const { owner, judged } = targetOf(call.resource);
      return { body: await visit(call, { actor: memberOf(call.actor), owner }, judged) };
    },
  },
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/help',
    action: 'carogotchi.help',
    schema: helpRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => {
      const { owner, judged } = targetOf(call.resource);
      return { body: await help(call, { actor: memberOf(call.actor), owner }, judged, call.input) };
    },
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/gift',
    action: 'carogotchi.gift',
    schema: giftRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => {
      const { owner, judged } = targetOf(call.resource);
      return { body: await gift(call, { actor: memberOf(call.actor), owner }, judged, call.input) };
    },
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/emote',
    action: 'carogotchi.emote',
    schema: emoteRequestSchema,
    loadResource: loadClanCarogotchi,
    idempotent: true,
    handler: async (call) => {
      const { owner, judged } = targetOf(call.resource);
      return {
        body: await emote(call, { actor: memberOf(call.actor), owner }, judged, call.input),
      };
    },
  }),
];

// The policy has already refused whoever lacks these; the checks give the compiler its proof.

function memberOf(actor: Actor) {
  if (actor.kind !== 'member') throw new ApiError('unauthenticated');
  return actor;
}

function targetOf({ carogotchiId, memberId, familyId, version }: Resource) {
  if (!carogotchiId || !memberId || !familyId || version === undefined) {
    throw new ApiError('not_found');
  }
  return { owner: { memberId, familyId }, judged: { id: carogotchiId, version } };
}
