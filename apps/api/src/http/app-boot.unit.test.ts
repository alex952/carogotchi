import type { Hono } from 'hono';
import { expect, it, vi } from 'vitest';
import type { HttpEnv } from './context';
import type { Route } from './routes';

// Stands for any future code that reaches the Hono instance and skips the route table.
vi.mock('./routes', async (original) => {
  const actual = await original<typeof import('./routes')>();
  return {
    ...actual,
    registerRoutes: (app: Hono<HttpEnv>, routes: readonly Route[]) => {
      app.get('/api/raw', () => new Response());
      return actual.registerRoutes(app, routes);
    },
  };
});

// The Worker entry point has already loaded these modules without the mock.
vi.resetModules();
const { createApp } = await import('./app');

it('refuses to boot with a route from outside the route table', () => {
  const store = { query: vi.fn(), commitBatch: vi.fn(), ping: vi.fn() };
  expect(() => createApp({ config: { publicOrigin: 'http://localhost' }, store })).toThrow(
    '/api/raw',
  );
});
