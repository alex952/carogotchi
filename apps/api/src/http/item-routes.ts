import { listMyItems } from '../features/items/items';
import type { Route } from './pipeline';
import { memberOf } from './route-parts';

/** Only reads: items are won by playing, and no route gives, removes or counts them (INV-3). */
export const itemRoutes: readonly Route[] = [
  {
    method: 'GET',
    path: '/api/items',
    action: 'items.listMine',
    handler: async (call) => ({ body: await listMyItems(call, memberOf(call.actor).memberId) }),
  },
];
