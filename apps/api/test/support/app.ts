import { testEnv } from './env';
import { createApp, createD1Store, loadAppConfig, type Route, type Store } from './seams';

export const ORIGIN = 'http://localhost:5173';

export function buildApp(options: { routes?: Route[]; store?: Store } = {}) {
  const app = createApp({
    config: loadAppConfig({ PUBLIC_ORIGIN: ORIGIN, AUTH_PEPPER: '0'.repeat(64) }),
    store: options.store ?? createD1Store(testEnv.DB),
    routes: options.routes ?? [],
  });
  return {
    request: async (path: string, init?: RequestInit) =>
      app.fetch(new Request(new URL(path, ORIGIN), init)),
  };
}
