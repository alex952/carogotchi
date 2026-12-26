import type { Context, Hono, MiddlewareHandler } from 'hono';
import { runWithRetry } from '../store/commit-batch';
import type { HttpEnv } from './context';
import { ApiError } from './errors';
import { type Action, type Actor, authorise, type Resource } from './policy';

export interface Route {
  readonly method: 'GET' | 'POST';
  readonly path: `/api/${string}`;
  readonly action: Action;
  /**
   * On a `POST` it runs again from the start when its batch collides, so it must not call
   * `runWithRetry` nor set response headers before it commits.
   */
  readonly handler: (context: Context<HttpEnv>) => Response | Promise<Response>;
}

type RouteHandler = (context: Context<HttpEnv>) => Promise<Response>;

/**
 * Throws while the Worker is loading if a route has no action, so it never starts.
 * Returns the handlers it registered, for `assertRouteTable`.
 */
export function registerRoutes(
  app: Hono<HttpEnv>,
  routes: readonly Route[],
): ReadonlySet<RouteHandler> {
  const registered = new Set<RouteHandler>();
  for (const route of routes) {
    const { method, path, action } = route;
    if (!action) {
      throw new Error(`Route ${method} ${path} has no policy action`);
    }
    // Whatever must happen once per request belongs here, outside the repeated attempt.
    const handle: RouteHandler = (context) => {
      const attempt = () => runAttempt(context, route);
      return method === 'GET' ? attempt() : runWithRetry(attempt);
    };
    app.on(method, path, handle);
    registered.add(handle);
  }
  return registered;
}

/** Resolves, authorises and runs as one unit, so no attempt commits on a stale permission. */
async function runAttempt(
  context: Context<HttpEnv>,
  { action, handler }: Route,
): Promise<Response> {
  const { actor, resource } = await resolveAccess(context);
  if (!authorise(actor, action, resource)) {
    throw new ApiError(actor.kind === 'anonymous' ? 'unauthenticated' : 'forbidden');
  }
  context.set('actor', actor);
  return handler(context);
}

/** There are no sessions or resources yet, so nobody can be anything but anonymous. */
async function resolveAccess(
  _context: Context<HttpEnv>,
): Promise<{ actor: Actor; resource: Resource }> {
  return { actor: { kind: 'anonymous' }, resource: {} };
}

/** Throws if the app holds a handler that is not in `known`: it would skip the policy. */
export function assertRouteTable(
  app: Hono<HttpEnv>,
  known: ReadonlySet<RouteHandler | MiddlewareHandler<HttpEnv>>,
): void {
  for (const { method, path, handler } of app.routes) {
    if (!known.has(handler)) {
      throw new Error(`Route ${method} ${path} is not in the route table`);
    }
  }
}
