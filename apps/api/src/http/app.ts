import type { ErrorCode } from '@caromagotchi/contracts/errors';
import { type Context, Hono, type MiddlewareHandler } from 'hono';
import { routePath } from 'hono/route';
import { createPepperedCrypto } from '../features/clan/crypto';
import { ConflictError } from '../store/commit-batch';
import { carodexRoutes } from './carodex-routes';
import { carogotchiRoutes } from './carogotchi-routes';
import { clanRoutes } from './clan-routes';
import type { HttpEnv } from './context';
import { ApiError, errorResponse } from './errors';
import { itemRoutes } from './item-routes';
import { metricsRoutes } from './metrics-routes';
import type { PipelinePorts, Route } from './pipeline';
import { assertRouteTable, registerRoutes } from './routes';
import { socialRoutes } from './social-routes';
import { wallRoutes } from './wall-routes';

export interface AppDependencies extends Omit<PipelinePorts, 'peppered'> {
  /** Added to the built-in routes. */
  readonly routes?: readonly Route[];
}

/** Not the Hono instance: a route added to that one would skip the policy. */
export interface App {
  fetch(request: Request): Promise<Response>;
}

/** Every route that the game serves. */
export const builtInRoutes: readonly Route[] = [
  {
    method: 'GET',
    path: '/api/health',
    action: 'health.read',
    handler: async ({ store }) => {
      await store.ping();
      return { body: { status: 'ok' } };
    },
  },
  ...clanRoutes,
  ...carogotchiRoutes,
  ...carodexRoutes,
  ...socialRoutes,
  ...itemRoutes,
  ...metricsRoutes,
  ...wallRoutes,
];

export function createApp({ routes = [], ...dependencies }: AppDependencies): App {
  const app = new Hono<HttpEnv>();

  const observe: MiddlewareHandler<HttpEnv> = async (context, next) => {
    const startedAt = Date.now();
    const requestId = crypto.randomUUID();
    context.set('requestId', requestId);
    await next();
    const { headers } = context.res;
    headers.set('Cache-Control', 'no-store');
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
    headers.set('Referrer-Policy', 'same-origin');
    headers.set('X-Content-Type-Options', 'nosniff');
    console.log({
      requestId,
      route: routePath(context, -1),
      status: context.res.status,
      durationMs: Date.now() - startedAt,
      code: context.get('errorCode'),
    });
  };
  app.use(observe);

  const registered = registerRoutes(app, [...builtInRoutes, ...routes], {
    ...dependencies,
    peppered: createPepperedCrypto(dependencies.config.authPepper),
  });
  assertRouteTable(app, new Set([observe, ...registered]));

  app.notFound((context) => fail(context, 'not_found'));
  app.onError((error, context) => {
    if (error instanceof ApiError) return fail(context, error.code, error.details);
    return fail(context, error instanceof ConflictError ? 'conflict' : 'internal');
  });

  return { fetch: async (request) => app.fetch(request) };
}

function fail(
  context: Context<HttpEnv>,
  code: ErrorCode,
  details?: Record<string, unknown>,
): Response {
  context.set('errorCode', code);
  return errorResponse(code, context.get('requestId'), details);
}
