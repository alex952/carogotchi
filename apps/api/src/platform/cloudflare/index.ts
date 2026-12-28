import { env } from 'cloudflare:workers';
import { createApp } from '../../http/app';
import { loadAppConfig } from './app-config';
import { clientKey } from './client-key';
import { createD1Store } from './d1-store';
import { createRateLimiter } from './rate-limiter';

// Built while the Worker loads: an invalid configuration or route stops it from starting.
const app = createApp({
  config: loadAppConfig(env),
  store: createD1Store(env.DB),
  clock: { now: () => Date.now() },
  seed: { next: () => crypto.getRandomValues(new Uint32Array(1))[0] as number },
  limiter: createRateLimiter(env.ENTRY_LIMITER),
  clientKey,
});

// Only the request is passed on, so nothing outside `platform` can reach `env`.
export default {
  fetch: (request) => app.fetch(request),
} satisfies ExportedHandler;
