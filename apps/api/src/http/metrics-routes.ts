import { metricsQuerySchema } from '@caromagotchi/contracts/metrics';
import { readMetrics } from '../features/metrics/metrics';
import type { Route } from './pipeline';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

export const metricsRoutes: readonly Route[] = [
  route({
    method: 'GET',
    path: '/api/admin/metrics',
    action: 'metrics.read',
    schema: metricsQuerySchema,
    handler: async (call) => ({ body: await readMetrics(call, call.input.week) }),
  }),
];
