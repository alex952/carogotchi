import { readFamilyCarodex, readMyCarodex } from '../features/collection/carodex';
import type { Route } from './pipeline';
import { memberOf } from './route-parts';

/**
 * Only reads. Whose Carodex it is comes from the session and from nowhere else: there is no route to
 * that of another Member or Family (E05-REQ-61).
 */
export const carodexRoutes: readonly Route[] = [
  {
    method: 'GET',
    path: '/api/carodex',
    action: 'carodex.readMine',
    handler: async (call) => ({ body: await readMyCarodex(call, memberOf(call.actor)) }),
  },
  {
    method: 'GET',
    path: '/api/carodex/family',
    action: 'carodex.readFamily',
    handler: async (call) => ({ body: await readFamilyCarodex(call, memberOf(call.actor)) }),
  },
];
