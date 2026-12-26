import { env } from 'cloudflare:workers';
import { createApp } from '../../http/app';
import { loadAppConfig } from './app-config';
import { createD1Store } from './d1-store';

// Built while the Worker loads: an invalid configuration or route stops it from starting.
const app = createApp({
  config: loadAppConfig(env),
  store: createD1Store(env.DB),
  clock: { now: () => Date.now() },
  // Story 1.4 binds the limiter of the platform; until then nothing is limited.
  limiter: { limit: async () => ({ success: true }) },
  clientKey: (request) => request.headers.get('CF-Connecting-IP') ?? 'unknown',
});

// Only the request is passed on, so nothing outside `platform` can reach `env`.
export default {
  fetch: (request) => app.fetch(request),
} satisfies ExportedHandler;
