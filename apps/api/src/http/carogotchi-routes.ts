import {
  adoptRequestSchema,
  careRequestSchema,
  hatchRequestSchema,
} from '@caromagotchi/contracts/carogotchi';
import { loadVisibleCarogotchi } from '../features/care/resources';
import { ApiError } from './errors';
import type { Route } from './pipeline';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

/** Contract step of story 2.2: a registered route answers `internal` until it has its logic. */
const notImplemented = (): never => {
  throw new ApiError('internal');
};

export const carogotchiRoutes: readonly Route[] = [
  route({
    method: 'GET',
    path: '/api/carogotchis',
    action: 'carogotchis.listMine',
    handler: notImplemented,
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/adopt',
    action: 'carogotchi.adopt',
    schema: adoptRequestSchema,
    handler: notImplemented,
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/care',
    action: 'carogotchi.care',
    schema: careRequestSchema,
    loadResource: loadVisibleCarogotchi,
    handler: notImplemented,
  }),
  route({
    method: 'POST',
    path: '/api/carogotchis/:id/hatch',
    action: 'carogotchi.hatch',
    schema: hatchRequestSchema,
    loadResource: loadVisibleCarogotchi,
    handler: notImplemented,
  }),
];
