import { visitRequestSchema } from '@caromagotchi/contracts/interactions';
import { loadVisibleCarogotchi } from '../features/care/resources';
import { readClan } from '../features/social/clan';
import { readPage } from '../features/social/page';
import { visit } from '../features/social/visit';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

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
    loadResource: loadVisibleCarogotchi,
    handler: async (call) => ({
      body: await readPage(call, memberOf(call.actor), targetOf(call.resource).judged.id),
    }),
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/visit',
    action: 'carogotchi.visit',
    schema: visitRequestSchema,
    loadResource: loadVisibleCarogotchi,
    handler: async (call) => {
      const { owner, judged } = targetOf(call.resource);
      return { body: await visit(call, { actor: memberOf(call.actor), owner }, judged) };
    },
  },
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
