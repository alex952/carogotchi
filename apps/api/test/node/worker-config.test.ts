import { describe, expect, it } from 'vitest';
import { exists, parseJsonc, read, walk } from '../support/repo';

interface Config {
  [key: string]: unknown;
  main?: string;
  workers_dev?: boolean;
  preview_urls?: boolean;
  assets?: unknown;
  d1_databases?: unknown[];
  observability?: { logs?: { invocation_logs?: boolean } };
  ratelimits?: Array<{ namespace_id: string; simple: { limit: number; period: number } }>;
  env?: Record<string, Config>;
}

const config = () => parseJsonc<Config>(read('apps/api/wrangler.jsonc'));

/** The top-level configuration and each named environment. */
const environments = (): Array<[string, Config]> => [
  ['default', config()],
  ...Object.entries(config().env ?? {}),
];

describe('wrangler configuration', () => {
  it('E01-REQ-01: one Worker configuration, with a script and static assets', () => {
    const all = walk('apps').filter((f) => /(^|\/)wrangler\.(jsonc?|toml)$/.test(f));
    expect(all).toEqual(['apps/api/wrangler.jsonc']);
    expect(exists('apps/web/package.json')).toBe(true);
    expect(config().main).toBeTruthy();
    expect(config().assets).toBeTruthy();
  });

  it('E01-REQ-04: declares a preview environment with its own D1 database', () => {
    const preview = config().env?.preview;
    expect(preview, 'env.preview').toBeTruthy();
    expect(preview?.d1_databases).toHaveLength(1);
  });

  it('E01-REQ-02: D1 is the only store and no paid service is bound', () => {
    const excluded = [
      'kv_namespaces',
      'r2_buckets',
      'queues',
      'durable_objects',
      'hyperdrive',
      'vectorize',
      'analytics_engine_datasets',
      'ai',
      'browser',
      'containers',
      'workflows',
      'pipelines',
      'services',
      'dispatch_namespaces',
      'limits',
      'logpush',
    ];
    for (const [name, env] of environments()) {
      expect(
        excluded.filter((key) => env[key] !== undefined),
        `environment ${name}`,
      ).toEqual([]);
    }
    expect(config().d1_databases).toHaveLength(1);
  });

  it('E01-REQ-33: every environment limits to 60 requests a minute, each with its own counter', () => {
    // `ratelimits` is not inherited: an environment without it has no limiter.
    const limits = environments().map(([, env]) => env.ratelimits ?? []);

    for (const [index, [name]] of environments().entries()) {
      expect(
        limits[index]?.map(({ simple }) => simple),
        `environment ${name}`,
      ).toEqual([{ limit: 60, period: 60 }]);
    }
    const namespaces = limits.flat().map((limit) => limit.namespace_id);
    expect(new Set(namespaces).size).toBe(namespaces.length);
  });

  it('E01-REQ-28, E01-REQ-33: no environment serves its old versions on a URL of their own', () => {
    // An old version may lack the waits and the limiter, and it writes to the same database.
    expect(config().preview_urls, 'the value that a new environment inherits').toBe(false);
    for (const [name, env] of environments()) {
      expect(env.preview_urls ?? config().preview_urls, `environment ${name}`).toBe(false);
    }
    // Without the key, Wrangler leaves the setting of a deployed Worker as it is.
    expect(config().env?.preview?.preview_urls, 'said for preview itself').toBe(false);
    expect(config().env?.preview?.workers_dev, 'preview is deployed on workers.dev').toBe(true);
  });

  it('E01-REQ-128: automatic invocation logs are switched off everywhere', () => {
    for (const [name, env] of environments()) {
      // `observability` is inherited by environments that do not override it.
      const observability = env.observability ?? config().observability;
      expect(observability?.logs?.invocation_logs, `environment ${name}`).toBe(false);
    }
  });
});

describe('static asset headers', () => {
  // `pnpm dev` does not apply `_headers`, so the deployed policy is checked here.
  it("E01-REQ-40: every path is served with default-src 'self'", () => {
    const headers = read('apps/web/public/_headers');
    expect(headers).toMatch(/^\/\*[ \t]*$/m);
    const policy = /Content-Security-Policy:[ \t]*(.+)$/im.exec(headers)?.[1] ?? '';
    expect(policy).toMatch(/(^|;)\s*default-src 'self'\s*(;|$)/);
    expect(policy).not.toMatch(/https?:|\*|'unsafe-(inline|eval)'/);
  });

  // A static file, the Vite configuration and the Worker cannot share one constant.
  it('E01-REQ-40: assets, dev server and API declare the same policy', () => {
    const declared = [
      'apps/web/public/_headers',
      'apps/web/vite.config.ts',
      'apps/api/src/http/app.ts',
    ].map((file) => /Content-Security-Policy['"]?[:,]\s*"?([^"\n]+)/.exec(read(file))?.[1]);

    expect(declared[0]).toBeTruthy();
    expect(new Set(declared).size, JSON.stringify(declared)).toBe(1);
  });

  it.each(['apps/web/public/_headers', 'apps/web/vite.config.ts', 'apps/api/src/http/app.ts'])(
    'E01-REQ-40: %s declares the other security headers',
    (file) => {
      expect(read(file)).toMatch(/Referrer-Policy['"]?[:,]\s*'?same-origin\b/);
      expect(read(file)).toMatch(/X-Content-Type-Options['"]?[:,]\s*'?nosniff\b/);
    },
  );
});
