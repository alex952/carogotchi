import {
  adoptRequestSchema,
  careRequestSchema,
  evolveRequestSchema,
  hatchRequestSchema,
  renameCarogotchiRequestSchema,
} from '@caromagotchi/contracts/carogotchi';
import { adopt, hatch, type JudgedCarogotchi, listMine, takeCare } from '../features/care/commands';
import { loadVisibleCarogotchi } from '../features/care/resources';
import { loadActiveMember } from '../features/clan/resources';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

/** Contract step of story 2.4: a registered route answers `internal` until it has its logic. */
const notImplemented = (): never => {
  throw new ApiError('internal');
};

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
    handler: notImplemented,
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/rename',
    action: 'carogotchi.rename',
    schema: renameCarogotchiRequestSchema,
    loadResource: loadVisibleCarogotchi,
    handler: notImplemented,
  }),
  route({
    method: 'GET',
    path: '/api/members/:id/carogotchis',
    action: 'memberCarogotchis.list',
    loadResource: loadActiveMember,
    handler: notImplemented,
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
