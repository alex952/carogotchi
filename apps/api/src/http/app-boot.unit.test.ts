import { expect, it, vi } from 'vitest';
import type { registerRoutes } from './routes';

// Stands for any future code that reaches the Hono instance and skips the route table.
vi.mock('./routes', async (original) => {
  const actual = await original<typeof import('./routes')>();
  return {
    ...actual,
    registerRoutes: (...[app, ...rest]: Parameters<typeof registerRoutes>) => {
      app.get('/api/raw', () => new Response());
      return actual.registerRoutes(app, ...rest);
    },
  };
});

// The Worker entry point has already loaded these modules without the mock.
vi.resetModules();
const { createApp } = await import('./app');

it('refuses to boot with a route from outside the route table', () => {
  const store = { query: vi.fn(), commitBatch: vi.fn(), ping: vi.fn() };
  const dependencies = {
    config: { publicOrigin: 'http://localhost', authPepper: '' },
    store,
    clock: { now: () => 0 },
    seed: { next: () => 0 },
    limiter: { limit: async () => ({ success: true }) },
    clientKey: () => 'client',
  };
  expect(() => createApp(dependencies)).toThrow('/api/raw');
});
