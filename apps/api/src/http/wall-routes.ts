import { markSeenRequestSchema, wallQuerySchema } from '@caromagotchi/contracts/wall';
import { readRanking } from '../features/metrics/ranking';
import { readWall } from '../features/wall/wall';
import { markSeen, readWhileAway } from '../features/wall/while-away';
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
  {
    method: 'GET',
    path: '/api/while-away',
    action: 'whileAway.read',
    handler: async (call) => ({ body: await readWhileAway(call, memberOf(call.actor)) }),
  },
  route({
    method: 'POST',
    path: '/api/while-away/seen',
    action: 'whileAway.markSeen',
    schema: markSeenRequestSchema,
    handler: async (call) => ({ body: await markSeen(call, memberOf(call.actor), call.input) }),
  }),
  {
    method: 'GET',
    path: '/api/ranking',
    action: 'ranking.read',
    handler: async (call) => ({ body: await readRanking(call, memberOf(call.actor)) }),
  },
];
