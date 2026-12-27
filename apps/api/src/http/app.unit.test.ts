import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../store/commit-batch';
import type { Store } from '../store/store';
import { type AppDependencies, createApp } from './app';
import type { HttpEnv } from './context';
import type { PipelinePorts } from './pipeline';
import { type Action, type Actor, authorise, denialReason } from './policy';
import { registerRoutes } from './routes';

const config = { publicOrigin: 'http://localhost', authPepper: '' };
const dependencies = (store: Store): AppDependencies => ({
  config,
  store,
  clock: { now: () => 0 },
  seed: { next: () => 0 },
  limiter: { limit: async () => ({ success: true }) },
  clientKey: () => 'client',
});
const failingWith = (error: Error): Store => ({
  query: () => Promise.reject(error),
  commitBatch: () => Promise.reject(error),
  ping: () => Promise.reject(error),
});

const pass = { id: 'p', familyId: 'f' };
const operator = { kind: 'operator' } as const;
const member = {
  kind: 'member',
  memberId: 'm',
  familyId: 'f',
  role: 'clan_admin',
  mustChoosePin: false,
  pinFresh: true,
} as const;

describe('policy', () => {
  it('denies an action that nobody granted', () => {
    expect(authorise(member, 'toString' as Action, {})).toBe(false);
  });

  it.each<[Action, Actor, ReturnType<typeof denialReason>]>([
    ['operator.bootstrap', operator, null],
    ['operator.bootstrap', member, 'not_found'],
    ['operator.resetClanAdmin', { kind: 'anonymous', pass }, 'not_found'],
    ['devicePass.redeem', { kind: 'anonymous' }, null],
    ['session.logout', { kind: 'anonymous' }, null],
    ['profiles.list', { kind: 'anonymous' }, 'unauthenticated'],
    ['profiles.list', { kind: 'anonymous', pass }, null],
    ['session.login', member, 'unauthenticated'],
    ['session.login', { ...member, pass }, null],
    ['me.read', { kind: 'anonymous', pass }, 'unauthenticated'],
    ['me.read', { ...member, mustChoosePin: true }, null],
    ['me.read', operator, 'unauthenticated'],
    ['me.choosePin', { kind: 'anonymous', pass }, 'unauthenticated'],
    ['me.choosePin', member, 'state_changed'],
    ['me.choosePin', { ...member, mustChoosePin: true }, null],
  ])('%s for %o: %s', (action, actor, denial) => {
    expect(denialReason(actor, action, {})).toBe(denial);
    expect(authorise(actor, action, {})).toBe(denial === null);
  });

  it('refuses to register a route without an action', () => {
    const route = { method: 'GET', path: '/api/x', handler: () => ({ body: {} }) } as const;
    const ports = {} as PipelinePorts;
    expect(() => registerRoutes(new Hono<HttpEnv>(), [route as never], ports)).toThrow('/api/x');
  });
});

it('exposes no way to add a route once the app is built', () => {
  const app = createApp(dependencies(failingWith(new Error('unused'))));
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
    const app = createApp(dependencies(failingWith(error)));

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
