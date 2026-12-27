import {
  adoptRequestSchema,
  careRequestSchema,
  hatchRequestSchema,
} from '@caromagotchi/contracts/carogotchi';
import { adopt, hatch, type JudgedCarogotchi, listMine, takeCare } from '../features/care/commands';
import { loadVisibleCarogotchi } from '../features/care/resources';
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
