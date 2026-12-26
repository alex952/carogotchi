import type { Context, Hono, MiddlewareHandler } from 'hono';
import type { HttpEnv } from './context';
import { type PipelinePorts, type Route, runRoute } from './pipeline';

type RouteHandler = (context: Context<HttpEnv>) => Promise<Response>;

/**
 * Throws while the Worker is loading if a route has no action, so it never starts.
 * Returns the handlers it registered, for `assertRouteTable`.
 */
export function registerRoutes(
  app: Hono<HttpEnv>,
  routes: readonly Route[],
  ports: PipelinePorts,
): ReadonlySet<RouteHandler> {
  const registered = new Set<RouteHandler>();
  for (const route of routes) {
    const { method, path, action } = route;
    if (!action) {
      throw new Error(`Route ${method} ${path} has no policy action`);
    }
    const handle: RouteHandler = (context) => runRoute(context, route, ports);
    app.on(method, path, handle);
    registered.add(handle);
  }
  return registered;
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
