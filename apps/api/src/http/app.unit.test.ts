import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../store/commit-batch';
import type { Store } from '../store/store';
import { createApp } from './app';
import type { HttpEnv } from './context';
import { type Action, authorise } from './policy';
import { registerRoutes } from './routes';

const config = { publicOrigin: 'http://localhost' };
const failingWith = (error: Error): Store => ({
  query: () => Promise.reject(error),
  commitBatch: () => Promise.reject(error),
  ping: () => Promise.reject(error),
});

describe('policy', () => {
  it('denies an action that nobody granted', () => {
    const actor = { kind: 'member', memberId: 'm', familyId: 'f', role: 'clan_admin' } as const;
    expect(authorise(actor, 'toString' as Action, {})).toBe(false);
  });

  it('refuses to register a route without an action', () => {
    const route = { method: 'GET', path: '/api/x', handler: () => new Response() } as const;
    expect(() => registerRoutes(new Hono<HttpEnv>(), [route as never])).toThrow('/api/x');
  });
});

it('exposes no way to add a route once the app is built', () => {
  const app = createApp({ config, store: failingWith(new Error('unused')) });
  // @ts-expect-error The public type has no routing methods.
  expect(app.get).toBeUndefined();
  expect(Object.keys(app)).toEqual(['fetch']);
});

describe('error envelope and request log', () => {
  it.each([
    ['/api/nowhere/secret-name', new Error('unused'), 404, 'not_found'],
    ['/api/health?pin=1234', new ConflictError(), 409, 'conflict'],
    ['/api/health?pin=1234', new Error('secret-name'), 500, 'internal'],
  ])('answers %s without personal data', async (path, error, status, code) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const app = createApp({ config, store: failingWith(error) });

    const response = await app.fetch(new Request(new URL(path, config.publicOrigin)));

    expect(response.status).toBe(status);
    const { requestId } = (await response.json<{ error: { requestId: string } }>()).error;
    expect(log.mock.calls).toEqual([
      [
        {
          requestId,
          route: status === 404 ? '/*' : '/api/health',
          status,
          durationMs: expect.any(Number),
          code,
        },
      ],
    ]);
    log.mockRestore();
  });
});
