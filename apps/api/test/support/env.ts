import type { D1Migration } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';

// Assumed D1 binding name in wrangler.jsonc: `DB`.
export const testEnv = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
  PUBLIC_ORIGIN: string;
};

/** Calls the real Worker entry point declared in wrangler.jsonc (no static assets). */
export function callWorker(path: string, init?: RequestInit): Promise<Response> {
  const worker = (exports as unknown as { default: { fetch: typeof fetch } }).default;
  return worker.fetch(new Request(new URL(path, testEnv.PUBLIC_ORIGIN), init));
}
