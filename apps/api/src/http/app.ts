import type { ErrorCode } from '@caromagotchi/contracts/errors';
import { type Context, Hono, type MiddlewareHandler } from 'hono';
import { routePath } from 'hono/route';
import { ConflictError } from '../store/commit-batch';
import type { Store } from '../store/store';
import type { HttpEnv } from './context';
import { ApiError, errorResponse } from './errors';
import type { AppConfig } from './platform-ports';
import { assertRouteTable, type Route, registerRoutes } from './routes';

export interface AppDependencies {
  readonly config: AppConfig;
  readonly store: Store;
  /** Added to the built-in routes. */
  readonly routes?: readonly Route[];
}

/** Not the Hono instance: a route added to that one would skip the policy. */
export interface App {
  fetch(request: Request): Promise<Response>;
}

export function createApp({ store, routes = [] }: AppDependencies): App {
  const app = new Hono<HttpEnv>();

  const observe: MiddlewareHandler<HttpEnv> = async (context, next) => {
    const startedAt = Date.now();
    const requestId = crypto.randomUUID();
    context.set('requestId', requestId);
    await next();
    context.res.headers.set('Content-Security-Policy', "default-src 'self'");
    console.log({
      requestId,
      route: routePath(context, -1),
      status: context.res.status,
      durationMs: Date.now() - startedAt,
      code: context.get('errorCode'),
    });
  };
  app.use(observe);

  const registered = registerRoutes(app, [
    {
      method: 'GET',
      path: '/api/health',
      action: 'health.read',
      handler: async (context) => {
        await store.ping();
        return context.json({ status: 'ok' });
      },
    },
    ...routes,
  ]);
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
