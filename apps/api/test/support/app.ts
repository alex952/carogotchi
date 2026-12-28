import { TestClock, TestSeed } from './clock';
import { testEnv } from './env';
import { FakeLimiter } from './limiter';
import { createApp, createD1Store, loadAppConfig, type Route, type Store } from './seams';
import { TEST_SECRETS } from './secrets';

export const ORIGIN = 'http://localhost:5173';

/** The header that identifies a client for the limit per IP address in tests. */
export const CLIENT_HEADER = 'x-test-client';

export interface AppOptions {
  routes?: Route[];
  store?: Store;
  clock?: TestClock;
  seed?: TestSeed;
  limiter?: FakeLimiter;
  /** Changes the environment: `{ OPERATOR_TOKEN: undefined }` leaves the operator without one. */
  env?: Record<string, string | undefined>;
}

export function buildApp({
  routes = [],
  store = createD1Store(testEnv.DB),
  clock = new TestClock(),
  seed = new TestSeed(),
  limiter = new FakeLimiter(),
  env = {},
}: AppOptions = {}) {
  const app = createApp({
    config: loadAppConfig({ PUBLIC_ORIGIN: ORIGIN, ...TEST_SECRETS, ...env }),
    store,
    clock,
    seed,
    limiter,
    clientKey: (request) => request.headers.get(CLIENT_HEADER) ?? 'test-client',
    routes,
  });
  const request = async (path: string, init?: RequestInit) =>
    app.fetch(new Request(new URL(path, ORIGIN), init));
  return {
    clock,
    seed,
    limiter,
    /** Sends exactly what it is given: no `Origin` unless `init` has it. */
    request,
    /** A `POST` as the web sends it: JSON, from its own origin. */
    post: (path: string, body: unknown = {}, headers: Record<string, string> = {}) =>
      request(path, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
  };
}

/** The header that identifies the operator. */
export const operatorHeaders = (token = TEST_SECRETS.OPERATOR_TOKEN) => ({
  authorization: `Bearer ${token}`,
});
