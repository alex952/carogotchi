import { listMyItems } from '../features/items/items';
import { ApiError } from './errors';
import type { Route } from './pipeline';

/** Only reads: items are won by playing, and no route gives, removes or counts them (INV-3). */
export const itemRoutes: readonly Route[] = [
  {
    method: 'GET',
    path: '/api/items',
    action: 'items.listMine',
    handler: async (call) => {
      // The policy has already refused whoever has no session; the check is for the compiler.
      if (call.actor.kind !== 'member') throw new ApiError('unauthenticated');
      return { body: await listMyItems(call, call.actor.memberId) };
    },
  },
];
