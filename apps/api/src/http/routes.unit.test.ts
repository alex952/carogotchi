import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HttpEnv } from './context';
import type { Route } from './pipeline';

// The only action today is always granted, so the decision is replaced to vary it.
vi.mock('./policy', async (original) => ({
  ...(await original<typeof import('./policy')>()),
  authorise: vi.fn(),
  denialReason: () => 'unauthenticated',
}));

// The Worker entry point has already loaded these modules without the mock.
vi.resetModules();
const { createApp } = await import('./app');
const { authorise } = await import('./policy');
const { assertRouteTable } = await import('./routes');
const { createD1Store } = await import('../platform/cloudflare/d1-store');

const store = createD1Store(env.DB);
const config = { publicOrigin: 'http://localhost', authPepper: '' };

const send = (route: Pick<Route, 'method' | 'handler'>) =>
  createApp({
    config,
    store,
    clock: { now: () => 0 },
    seed: { next: () => 0 },
    limiter: { limit: async () => ({ success: true }) },
    clientKey: () => 'client',
    routes: [{ ...route, path: '/api/test', action: 'health.read' }],
  }).fetch(
    new Request('http://localhost/api/test', {
      method: route.method,
      headers: { origin: config.publicOrigin },
    }),
  );

beforeEach(async () => {
  vi.mocked(authorise).mockReset().mockReturnValue(true);
  await env.DB.exec('DROP TABLE IF EXISTS things');
  await env.DB.exec('CREATE TABLE things (id TEXT PRIMARY KEY, version INTEGER NOT NULL)');
  await env.DB.exec("INSERT INTO things VALUES ('a', 1)");
});

/** Collides on its first run and would commit on the second. */
const collidingOnce = () => {
  let version = 0;
  return vi.fn(async () => {
    await store.commitBatch({
      guards: [{ name: 'versionIs', table: 'things' as never, id: 'a', version: version++ }],
      statements: [{ sql: 'UPDATE things SET version = version + 1', params: [] }],
    });
    return { body: {} };
  });
};

describe('command routes', () => {
  it('authorise again on every attempt', async () => {
    const handler = collidingOnce();

    expect((await send({ method: 'POST', handler })).status).toBe(200);

    expect(handler).toHaveBeenCalledTimes(2);
    expect(authorise).toHaveBeenCalledTimes(2);
    expect(await store.query('SELECT version FROM things')).toEqual([{ version: 2 }]);
  });

  it('commit nothing when the permission is revoked between attempts', async () => {
    vi.mocked(authorise).mockReturnValueOnce(true).mockReturnValue(false);
    const handler = collidingOnce();

    expect((await send({ method: 'POST', handler })).status).toBe(401);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(await store.query('SELECT version FROM things')).toEqual([{ version: 1 }]);
  });
});

it('a read route authorises and runs once', async () => {
  const handler = vi.fn(() => ({ body: {} }));

  await send({ method: 'GET', handler });

  expect(handler).toHaveBeenCalledTimes(1);
  expect(authorise).toHaveBeenCalledTimes(1);
});

describe('assertRouteTable', () => {
  it.each(['get', 'all'] as const)('rejects a route added with app.%s', (method) => {
    const app = new Hono<HttpEnv>();
    const known = async () => new Response();
    app.get('/api/known', known);
    expect(() => assertRouteTable(app, new Set([known]))).not.toThrow();

    app[method]('/api/raw', () => new Response());

    expect(() => assertRouteTable(app, new Set([known]))).toThrow('/api/raw');
  });
});
