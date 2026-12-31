import { wallQuerySchema } from '@caromagotchi/contracts/wall';
import { readWall } from '../features/wall/wall';
import type { Route } from './pipeline';
import { memberOf, route } from './route-parts';

/** What has happened in the Clan (E08). Whose Family it is comes from the session. */
export const wallRoutes: readonly Route[] = [
  route({
    method: 'GET',
    path: '/api/wall',
    action: 'wall.read',
    schema: wallQuerySchema,
    handler: async (call) => ({ body: await readWall(call, memberOf(call.actor), call.input) }),
  }),
];
