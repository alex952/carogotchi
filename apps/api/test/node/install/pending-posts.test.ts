/**
 * Story 9.2: which `POST` hold the reload, and that the gate asks what holds at that moment
 * (CONTRACTS-9.2.md, R504, R507 and R529). With a network that the test answers.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiPost, apiRefresh, pendingPosts } from '../../../../web/src/app/api-client.ts';
import { canReload, letReload } from '../../../../web/src/app/reload-gate.ts';
import type { HomeNow } from '../../../../web/src/app/reload-rules.ts';

interface Held {
  readonly answer: (response: Response) => void;
  readonly cut: () => void;
}
let held: Held[] = [];

beforeEach(() => {
  held = [];
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal(
    'fetch',
    (_: string, { signal }: RequestInit = {}) =>
      new Promise<Response>((resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason));
        held.push({ answer: resolve, cut: () => reject(new TypeError('cut')) });
      }),
  );
});
afterEach(() => {
  expect(pendingPosts(), 'none is left counted').toBe(0);
  vi.unstubAllGlobals();
});

const json = (status: number, body: unknown) => Response.json(body, { status });
const settled = (sent: Promise<unknown>) => sent.then(vi.fn(), vi.fn());

describe('what counts as a `POST` without its answer (R507, R529)', () => {
  it.each([
    ['answered', ({ answer }: Held) => answer(json(200, {}))],
    ['refused', ({ answer }: Held) => answer(json(409, { error: { code: 'state_changed' } }))],
    ['answered with what is no JSON', ({ answer }: Held) => answer(new Response('<html>'))],
    ['stopped by the edge', ({ answer }: Held) => answer(new Response('', { status: 429 }))],
    ['cut', ({ cut }: Held) => cut()],
  ] as const)('E09-REQ-42, E09-REQ-43: until it is %s', async (_, end) => {
    const sent = settled(apiPost('/api/x', {}));
    expect(pendingPosts()).toBe(1);

    end(held[0] as Held);
    await sent;
    expect(pendingPosts()).toBe(0);
  });

  it('E09-REQ-42, E09-REQ-43: until the web gives it up, without waiting for the network', async () => {
    const giving = new AbortController();
    const sent = settled(apiPost('/api/x', {}, giving.signal));
    expect(pendingPosts()).toBe(1);

    giving.abort();
    await sent;
    expect(pendingPosts()).toBe(0);
  });

  it('E09-REQ-42, E09-REQ-43: each one by itself, and no read', async () => {
    const reads = [settled(apiGet('/api/x')), settled(apiRefresh('/api/x'))];
    expect(pendingPosts()).toBe(0);
    const posts = [settled(apiPost('/api/x', {})), settled(apiPost('/api/x', {}))];
    expect(pendingPosts()).toBe(2);

    held[3]?.answer(json(200, {}));
    await posts[1];
    expect(pendingPosts()).toBe(1);
    for (const { answer } of held) answer(json(200, {}));
    await Promise.all([...reads, ...posts]);
  });
});

describe('the gate (R504)', () => {
  const HOME: HomeNow = { free: true, retrying: false, untold: 0, installing: false };

  it('E09-REQ-42, E09-REQ-43: asks Casa at that moment, and only while it is on the screen', () => {
    expect(canReload(), 'no Casa').toBe(false);
    let now = HOME;
    const stop = letReload(() => now);
    expect(canReload()).toBe(true);
    now = { ...HOME, free: false };
    expect(canReload()).toBe(false);
    now = HOME;
    expect(canReload()).toBe(true);

    stop();
    expect(canReload()).toBe(false);
  });

  it('E09-REQ-42: a Casa that closes late does not silence the one that has taken its place', () => {
    const stopFirst = letReload(() => ({ ...HOME, free: false }));
    const stopSecond = letReload(() => HOME);
    stopFirst();
    expect(canReload()).toBe(true);
    stopSecond();
    expect(canReload()).toBe(false);
  });

  it('E09-REQ-42, E09-REQ-43 (D-E09-24): a `POST` on its way or no connection holds it', async () => {
    const stop = letReload(() => HOME);
    const sent = settled(apiPost('/api/x', {}));
    expect(canReload()).toBe(false);
    held[0]?.answer(json(200, {}));
    await sent;
    expect(canReload()).toBe(true);

    vi.stubGlobal('navigator', { onLine: false });
    expect(canReload()).toBe(false);
    stop();
  });
});
