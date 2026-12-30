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
import type { JudgedCarogotchi } from '../features/care/command-parts';
import { adopt, evolve, hatch, listMine, rename, takeCare } from '../features/care/commands';
import { claim, comeHome, rest } from '../features/care/home';
import { listForAnyone } from '../features/care/queries';
import { loadVisibleCarogotchi } from '../features/care/resources';
import type { Owner } from '../features/care/transition-facts';
import { loadActiveMember } from '../features/clan/resources';
import { loadEggGrant } from '../features/grants/grants';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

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

// The policy has already refused whoever lacks these; the checks give the compiler its proof.

function memberOf(actor: Actor) {
  if (actor.kind !== 'member') throw new ApiError('unauthenticated');
  return actor;
}

function judged({ carogotchiId, version }: Resource): JudgedCarogotchi {
  if (!carogotchiId || version === undefined) throw new ApiError('not_found');
  return { id: carogotchiId, version };
}

function grantOf({ grantId }: Resource): string {
  if (!grantId) throw new ApiError('not_found');
  return grantId;
}

function ownerOf({ memberId, familyId }: Resource): Owner {
  if (!memberId || !familyId) throw new ApiError('not_found');
  return { memberId, familyId };
}
