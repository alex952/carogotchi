import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { type Action, type Actor, isAllowed, PUBLIC_ACTION, type Route } from '../support/seams';

const pin = { mustChoosePin: false, pinFresh: true };

const actors: ReadonlyArray<[string, Actor]> = [
  ['anonymous', { kind: 'anonymous' }],
  ['member', { kind: 'member', memberId: 'm-1', familyId: 'f-1', role: 'member', ...pin }],
  [
    'family_admin',
    { kind: 'member', memberId: 'm-2', familyId: 'f-1', role: 'family_admin', ...pin },
  ],
  ['clan_admin', { kind: 'member', memberId: 'm-3', familyId: 'f-1', role: 'clan_admin', ...pin }],
];

// Includes names inherited from Object.prototype, which a lookup table could grant by mistake.
const ungranted = ['test.never-granted', '', '*', 'toString', 'constructor', '__proto__'];

describe('authorise', () => {
  describe.each(actors)('for %s', (_name, actor) => {
    it.each(ungranted)('E01-REQ-12: denies the ungranted action "%s" by default', (action) => {
      expect(isAllowed(actor, action, {})).toBe(false);
    });
  });

  it('E01-REQ-12: grants the health action to a request without a session', () => {
    expect(isAllowed({ kind: 'anonymous' }, PUBLIC_ACTION, {})).toBe(true);
  });

  it('E01-REQ-12: a route with an ungranted action is refused and its handler never runs', async () => {
    const handler = vi.fn(() => ({ body: { ok: true } }));
    const app = buildApp({
      routes: [
        {
          method: 'GET',
          path: '/api/test/secret',
          // Deliberate: an action that the policy does not know.
          action: 'test.never-granted' as Action,
          handler,
        },
      ],
    });

    // The client claims an identity: the actor must come from the session only.
    const response = await app.request('/api/test/secret?role=clan_admin&memberId=m-3', {
      headers: { 'x-role': 'clan_admin', 'x-member-id': 'm-3' },
    });

    expect([401, 403]).toContain(response.status);
    const body = (await response.json()) as { error: { code: string } };
    expect(['unauthenticated', 'forbidden']).toContain(body.error.code);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('route registration', () => {
  // The cast is deliberate: the type already forbids a route without a valid action.
  const route = (action?: string) =>
    ({
      method: 'GET',
      path: '/api/test/route',
      ...(action === undefined ? {} : { action }),
      handler: () => ({ body: { ok: true } }),
    }) as Route;

  it('E01-REQ-13: the app refuses to boot when a route is registered without an action', () => {
    // Control: the same registration with an action boots.
    expect(() => buildApp({ routes: [route(PUBLIC_ACTION)] })).not.toThrow();
    expect(() => buildApp({ routes: [route()] })).toThrow();
  });

  it('E01-REQ-13: an empty action counts as no action', () => {
    expect(() => buildApp({ routes: [route(PUBLIC_ACTION)] })).not.toThrow();
    expect(() => buildApp({ routes: [route('')] })).toThrow();
  });
});
