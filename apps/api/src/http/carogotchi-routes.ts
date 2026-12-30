import {
  adoptRequestSchema,
  careRequestSchema,
  comeHomeRequestSchema,
  evolveRequestSchema,
  hatchRequestSchema,
  renameCarogotchiRequestSchema,
  restRequestSchema,
} from '@caromagotchi/contracts/carogotchi';
import { claimEggRequestSchema } from '@caromagotchi/contracts/collection';
import { adopt, evolve, hatch, listMine, rename, takeCare } from '../features/care/commands';
import { claim, comeHome, rest } from '../features/care/home';
import { listForAnyone } from '../features/care/queries';
import { loadVisibleCarogotchi } from '../features/care/resources';
import { loadActiveMember } from '../features/clan/resources';
import { loadEggGrant } from '../features/grants/grants';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Resource } from './policy';
import { judged, memberOf, ownerOf, route } from './route-parts';

export const carogotchiRoutes: readonly Route[] = [
  route({
    method: 'GET',
    path: '/api/carogotchis',
    action: 'carogotchis.listMine',
    handler: async (call) => ({ body: await listMine(call, memberOf(call.actor).memberId) }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/adopt',
    action: 'carogotchi.adopt',
    schema: adoptRequestSchema,
    idempotent: true,
    handler: async (call) => ({
      status: 201,
      body: await adopt(call, memberOf(call.actor), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/care',
    action: 'carogotchi.care',
    schema: careRequestSchema,
    loadResource: loadVisibleCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await takeCare(call, memberOf(call.actor), judged(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/hatch',
    action: 'carogotchi.hatch',
    schema: hatchRequestSchema,
    loadResource: loadVisibleCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await hatch(call, memberOf(call.actor), judged(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/evolve',
    action: 'carogotchi.evolve',
    schema: evolveRequestSchema,
    loadResource: loadVisibleCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await evolve(call, memberOf(call.actor), judged(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/rest',
    action: 'carogotchi.rest',
    schema: restRequestSchema,
    loadResource: loadVisibleCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await rest(call, memberOf(call.actor), judged(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/come-home',
    action: 'carogotchi.comeHome',
    schema: comeHomeRequestSchema,
    loadResource: loadVisibleCarogotchi,
    idempotent: true,
    handler: async (call) => ({
      body: await comeHome(call, memberOf(call.actor), judged(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/eggs/:id/claim',
    action: 'egg.claim',
    schema: claimEggRequestSchema,
    loadResource: loadEggGrant,
    idempotent: true,
    handler: async (call) => ({
      status: 201,
      body: await claim(call, memberOf(call.actor), grantOf(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/rename',
    action: 'carogotchi.rename',
    schema: renameCarogotchiRequestSchema,
    loadResource: loadVisibleCarogotchi,
    handler: async (call) => ({
      body: await rename(
        call,
        memberOf(call.actor),
        ownerOf(call.resource),
        judged(call.resource),
        call.input,
      ),
    }),
  }),
  route({
    method: 'GET',
    path: '/api/members/:id/carogotchis',
    action: 'memberCarogotchis.list',
    loadResource: loadActiveMember,
    handler: async ({ store, actor, resource, now }) => ({
      body: await listForAnyone(store, ownerOf(resource).memberId, memberOf(actor).memberId, now),
    }),
  }),
];

// The policy has already refused whoever lacks it; the check is for the compiler.
function grantOf({ grantId }: Resource): string {
  if (!grantId) throw new ApiError('not_found');
  return grantId;
}
