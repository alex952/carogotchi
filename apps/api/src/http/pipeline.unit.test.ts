import { emptySchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { AppOptions } from '../../test/support/app';
import { TEST_NOW, TestClock } from '../../test/support/clock';
import type { RetryableStoreError } from '../store/store';
import type { Route } from './pipeline';

// Nobody has a session yet, so access is replaced to vary it.
vi.mock('../features/clan/access', () => ({ resolveAccess: vi.fn(), renewAccess: vi.fn() }));

// The Worker entry point has already loaded these modules without the mock.
vi.resetModules();
const { buildApp, CLIENT_HEADER, operatorHeaders, ORIGIN } = await import('../../test/support/app');
const { FakeLimiter } = await import('../../test/support/limiter');
const { renewAccess, resolveAccess } = await import('../features/clan/access');
// The retry compares classes, so the errors must come from the same copy of the module.
const store = await import('../store/store');
const collision = (): RetryableStoreError => new store.RetryableStoreError('collision');

const session = {
  id: 's',
  memberId: 'm',
  familyId: 'f',
  role: 'member',
  mustChoosePin: false,
  pinVerifiedAt: TEST_NOW,
} as const;

beforeEach(() => {
  vi.mocked(resolveAccess).mockReset().mockResolvedValue({ session });
  vi.mocked(renewAccess).mockReset().mockResolvedValue();
});

const route = (over: Partial<Route> = {}): Route => ({
  method: 'POST',
  path: '/api/test/:id',
  action: 'me.read',
  handler: () => ({ body: {} }),
  ...over,
});

const appWith = (over: Partial<Route>, options: AppOptions = {}) =>
  buildApp({ ...options, routes: [route(over)] });

const codeOf = async (response: Response) =>
  (await response.json<{ error: { code: string; details?: unknown } }>()).error;

describe('stages before the attempt', () => {
  it.each([
    ['no secret', {}],
    ['a wrong secret', operatorHeaders('ab'.repeat(32))],
    ['another scheme', { authorization: 'Basic abc' }],
  ])(
    'an operator route with %s is not found, before looking at Origin or body',
    async (_, sent) => {
      const { request } = buildApp();
      const init = { method: 'POST', headers: sent, body: 'not json' };

      const response = await request('/api/operator/bootstrap', init);

      expect(response.status).toBe(404);
      expect(await codeOf(response)).toMatchObject({ code: 'not_found' });
    },
  );

  it('an operator route is not found when the secret is not configured', async () => {
    const { post } = buildApp({ env: { OPERATOR_TOKEN: undefined } });
    expect((await post('/api/operator/bootstrap', {}, operatorHeaders())).status).toBe(404);
  });

  it('the operator does not depend on the cookies of the browser', async () => {
    const handler = vi.fn(() => ({ body: {} }));
    const { post } = appWith({ action: 'operator.bootstrap', handler });

    expect((await post('/api/test/x', {}, operatorHeaders())).status).toBe(200);

    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ actor: { kind: 'operator' } }));
    expect(resolveAccess).not.toHaveBeenCalled();
  });

  it.each([
    ['none', {}],
    ['another', { origin: 'https://example.com' }],
    ['another, with Host as its own', { origin: 'http://evil.test', host: 'evil.test' }],
  ])('a POST with Origin %s is forbidden before it counts for the limit', async (_, headers) => {
    const { request, limiter } = appWith({ rateLimited: true });

    const response = await request('/api/test/x', { method: 'POST', headers });

    expect(response.status).toBe(403);
    expect(limiter.keys).toEqual([]);
  });

  it('a GET needs no Origin', async () => {
    expect((await appWith({ method: 'GET' }).request('/api/test/x')).status).toBe(200);
  });

  it('the limit comes before the schema and counts by client', async () => {
    const limiter = new FakeLimiter();
    limiter.allow = false;
    const { post } = appWith({ rateLimited: true, schema: emptySchema }, { limiter });

    const response = await post('/api/test/x', { extra: 1 }, { [CLIENT_HEADER]: 'one' });

    expect(response.status).toBe(429);
    expect(await codeOf(response)).toMatchObject({
      code: 'rate_limited',
      details: { retryAfterSeconds: 60 },
    });
    expect(limiter.keys).toEqual(['one']);
  });

  it.each([
    ['{"code":7,"extra":"4071"}', ['code', 'extra']],
    ['{}', ['code']],
    ['not json', []],
    ['[]', []],
  ])('names the invalid fields of %s, without a session', async (body, fields) => {
    const { request } = buildApp();
    const init = { method: 'POST', headers: { origin: ORIGIN }, body };

    const response = await request('/api/device-pass/redeem', init);

    expect(response.status).toBe(422);
    expect(await codeOf(response)).toMatchObject({ details: { fields: fields.toSorted() } });
    expect(resolveAccess).not.toHaveBeenCalled();
  });

  it.each([
    ['', {}],
    ['?week=3', { week: '3' }],
    ['?week=', { week: '' }],
  ])('a GET gives its query %s to the handler as text', async (query, input) => {
    const schema = z.strictObject({ week: z.string().optional() });
    const handler = vi.fn(() => ({ body: {} }));

    await appWith({ method: 'GET', schema, handler }).request(`/api/test/x${query}`);

    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ input }));
  });

  it.each([
    ['?week=1&week=2&week=3', ['week']],
    ['?other=1', ['other']],
    ['?__proto__=1', ['__proto__']],
  ])('names the invalid parameters of %s, without a session', async (query, fields) => {
    const schema = z.strictObject({ week: z.string().optional() });

    const response = await appWith({ method: 'GET', schema }).request(`/api/test/x${query}`);

    expect(response.status).toBe(422);
    expect(await codeOf(response)).toMatchObject({ details: { fields } });
    expect(resolveAccess).not.toHaveBeenCalled();
  });

  it('names ten invalid fields at most, the known ones first', async () => {
    const unknown = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`x${i}`, 1]));

    const response = await buildApp().post('/api/device-pass/redeem', { ...unknown, code: 7 });

    expect(response.status).toBe(422);
    const { details } = await codeOf(response);
    const { fields } = details as { fields: string[] };
    expect(fields).toHaveLength(10);
    expect(fields[0]).toBe('code');
  });

  /** A body that arrives in pieces, without `Content-Length`. */
  const inPieces = (piece: string, pieces: number) => {
    const pulled = { count: 0, cancelled: false };
    const body = new ReadableStream<Uint8Array>(
      {
        pull: (controller) => {
          if (pulled.count === pieces) return controller.close();
          pulled.count += 1;
          controller.enqueue(new TextEncoder().encode(piece));
        },
        cancel: () => {
          pulled.cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    return { body, pulled };
  };

  it('stops reading a body over 4 KiB and answers as for one that is not JSON', async () => {
    const { body, pulled } = inPieces(' '.repeat(1024), 40_000);
    const init = { method: 'POST', headers: { origin: ORIGIN }, body };

    const response = await buildApp().request('/api/device-pass/redeem', init);

    expect(response.status).toBe(422);
    expect(await codeOf(response)).toMatchObject({
      code: 'validation_failed',
      details: { fields: [] },
    });
    expect(pulled).toEqual({ count: 5, cancelled: true });
  });

  it('does not start to read a body that declares more than 4 KiB', async () => {
    const { body, pulled } = inPieces('{}', 1);
    const headers = { origin: ORIGIN, 'content-length': '4097' };

    const response = await buildApp().request('/api/device-pass/redeem', {
      method: 'POST',
      headers,
      body,
    });

    expect(response.status).toBe(422);
    expect(pulled.count).toBe(0);
  });

  it.each([
    [4096, 200],
    [4097, 422],
  ])('a valid body of %i bytes answers %i', async (length, status) => {
    const { request } = appWith({ schema: emptySchema });
    const init = { method: 'POST', headers: { origin: ORIGIN }, body: '{}'.padEnd(length) };

    expect((await request('/api/test/x', init)).status).toBe(status);
  });

  it('reads a character that arrives cut in two', async () => {
    const handler = vi.fn((_call: { input: unknown }) => ({ body: {} }));
    const bytes = new TextEncoder().encode('{"name":"ñ"}');
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controller.enqueue(bytes.slice(0, 10));
        controller.enqueue(bytes.slice(10));
        controller.close();
      },
    });
    const { request } = appWith({ schema: z.object({ name: z.string() }), handler });

    await request('/api/test/x', { method: 'POST', headers: { origin: ORIGIN }, body });

    expect(handler.mock.lastCall?.[0].input).toEqual({ name: 'ñ' });
  });
});

describe('the attempt', () => {
  it('resolves again on every attempt with the instant of the request', async () => {
    const clock = new TestClock();
    const handler = vi.fn(() => ({ body: {} }));
    handler.mockImplementationOnce(() => {
      clock.advance(5000);
      throw collision();
    });
    const loadResource = vi.fn(async (_store: unknown, id: string) => ({ memberId: id }));
    const { post } = appWith({ handler, loadResource }, { clock });
    const cookie = '__Host-session=one; __Host-device=two';

    expect((await post('/api/test/x', {}, { cookie })).status).toBe(200);

    const tokens = { session: 'one', device: 'two' };
    expect(vi.mocked(resolveAccess).mock.calls.map(([, ...rest]) => rest)).toEqual([
      [tokens, TEST_NOW],
      [tokens, TEST_NOW],
    ]);
    expect(loadResource).toHaveBeenCalledTimes(2);
    expect(handler).toHaveBeenLastCalledWith(
      expect.objectContaining({ resource: { memberId: 'x' }, tokens, now: TEST_NOW }),
    );
  });

  it('renews and reserves once, and gives the reservation to every attempt', async () => {
    const reserve = vi.fn(async () => 'reserved');
    const handler = vi.fn(() => ({ body: {} }));
    handler.mockImplementationOnce(() => {
      throw collision();
    });

    await appWith({ reserve, handler }).post('/api/test/x');

    expect(renewAccess).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls).toEqual([
      [expect.objectContaining({ reserved: 'reserved' })],
      [expect.objectContaining({ reserved: 'reserved' })],
    ]);
  });

  it('repeats a reservation that collided', async () => {
    const reserve = vi.fn(async () => 'reserved').mockRejectedValueOnce(collision());

    expect((await appWith({ reserve }).post('/api/test/x')).status).toBe(200);

    expect(reserve).toHaveBeenCalledTimes(2);
    expect(renewAccess).toHaveBeenCalledTimes(1);
  });

  it('neither renews nor reserves for a request that is refused', async () => {
    vi.mocked(resolveAccess).mockResolvedValue({});
    const reserve = vi.fn();

    expect((await appWith({ reserve }).post('/api/test/x')).status).toBe(401);

    expect(renewAccess).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it.each([
    [0, true],
    [600_000, true],
    [600_001, false],
  ])('a PIN written %i ms ago is fresh: %s', async (elapsed, pinFresh) => {
    const clock = new TestClock();
    clock.advance(elapsed);
    const handler = vi.fn(() => ({ body: {} }));

    await appWith({ handler }, { clock }).post('/api/test/x');

    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ actor: expect.objectContaining({ pinFresh }) }),
    );
  });
});

describe('the reason of unauthenticated', () => {
  const pass = { id: 'p', familyId: 'f' };
  const expired = { reason: 'expired' };

  it.each([
    ['a session route', 'me.read', { sessionExpired: true }, expired],
    ['a session route, with a pass', 'me.choosePin', { sessionExpired: true, pass }, expired],
    ['a session route without a session', 'me.read', {}, undefined],
    ['a session route with only a pass', 'me.read', { pass }, undefined],
    // What is missing here is the pass, whatever the session was.
    ['the list of profiles', 'profiles.list', { sessionExpired: true }, undefined],
    ['the login', 'session.login', { sessionExpired: true }, undefined],
  ] as const)('in %s (%s) with %j is %j', async (_, action, access, details) => {
    vi.mocked(resolveAccess).mockResolvedValue(access);

    const response = await appWith({ action }).post('/api/test/x');

    expect(response.status).toBe(401);
    const error = await codeOf(response);
    expect(error.code).toBe('unauthenticated');
    expect(error.details).toEqual(details);
    expect(renewAccess).not.toHaveBeenCalled();
  });

  it('is not given with any other refusal', async () => {
    vi.mocked(resolveAccess).mockResolvedValue({ session: { ...session, mustChoosePin: true } });

    const response = await appWith({ action: 'families.create' }).post('/api/test/x');

    expect(await codeOf(response)).toEqual({ code: 'forbidden', requestId: expect.any(String) });
  });

  it('is found again when the session expires between two attempts', async () => {
    const handler = vi.fn(() => {
      vi.mocked(resolveAccess).mockResolvedValue({ sessionExpired: true });
      throw collision();
    });

    const response = await appWith({ handler }).post('/api/test/x');

    expect(await codeOf(response)).toMatchObject({ code: 'unauthenticated', details: expired });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe('cookies', () => {
  it('writes the ones of the result with every attribute', async () => {
    const handler = () => ({
      status: 201 as const,
      body: {},
      cookies: { session: 'a', device: 'b' },
    });

    const response = await appWith({ handler }).post('/api/test/x');

    expect(response.status).toBe(201);
    expect(response.headers.getSetCookie()).toEqual([
      '__Host-session=a; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Strict',
      '__Host-device=b; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Strict',
    ]);
  });

  it('removes the session', async () => {
    const handler = () => ({ body: {}, cookies: { session: null } });

    const response = await appWith({ handler }).post('/api/test/x');

    expect(response.headers.getSetCookie()).toEqual([
      '__Host-session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict',
    ]);
  });

  it('writes nothing for an attempt that did not commit', async () => {
    const tokens = ['first', 'second'];
    const handler = vi.fn(async () => {
      const session = tokens.shift() as string;
      if (session === 'first') throw collision();
      return { body: {}, cookies: { session } };
    });

    const response = await appWith({ handler }).post('/api/test/x');

    expect(response.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^__Host-session=second;/),
    ]);
  });
});
