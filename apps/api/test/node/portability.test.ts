import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { exists, ROOT, read, sources, stripComments } from '../support/repo';

const ADAPTERS = 'apps/api/src/platform/cloudflare/';

const code = (file: string) => stripComments(read(file));

/** Every module specifier that code imports or re-exports: static, dynamic or `import()` type. */
function specifiers(source: string): string[] {
  const pattern = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"\n]+)['"]/g;
  return [...stripComments(source).matchAll(pattern)].map((match) => match[1] as string);
}

const imports = (file: string) => specifiers(read(file));

const isCloudflareModule = (specifier: string) =>
  /^(cloudflare:|@cloudflare\/|wrangler($|\/)|miniflare($|\/))/.test(specifier);

// `\b` takes an accent for the end of a word, and then «Envía un emote» would name `Env`.
const PLATFORM_TYPES =
  /(?<![\p{L}\p{N}_])(D1Database|D1PreparedStatement|D1Result|ExecutionContext|ExportedHandler|KVNamespace|R2Bucket|DurableObject\w*|ScheduledController|CloudflareBindings|Env)(?![\p{L}\p{N}_])/u;

// Matched on the raw text, because a reference directive is a comment.
const REFERENCE = /\/\/\/\s*<reference\b/;

const namesPlatformTypes = (source: string) =>
  PLATFORM_TYPES.test(stripComments(source)) || REFERENCE.test(source);

const outsideAdapters = () => sources().filter((file) => !file.startsWith(ADAPTERS));

const offenders = (files: string[], pattern: RegExp) =>
  files.filter((file) => pattern.test(code(file)));

describe('portability boundary', () => {
  it('has sources to scan (guards against a vacuous pass)', () => {
    expect(sources().some((file) => file.startsWith('apps/api/src/http/'))).toBe(true);
    expect(sources().some((file) => file.startsWith(ADAPTERS))).toBe(true);
    expect(sources().some((file) => file.startsWith('apps/web/src/'))).toBe(true);
  });

  it('E01-REQ-116: only platform/cloudflare imports Cloudflare modules', () => {
    const found = outsideAdapters().flatMap((file) =>
      imports(file)
        .filter(isCloudflareModule)
        .map((specifier) => `${file} imports ${specifier}`),
    );
    expect(found).toEqual([]);
  });

  it.each([
    ['const read = (env: Env) => env;', true],
    ['type Bindings = Env', true],
    ['Pick<Env, "DB">', true],
    ['Cloudflare.Env', true],
    ['(db: D1Database) => db', true],
    ['DurableObjectNamespace<Room>', true],
    ['<Sheet title="Envía un emote" />', false],
    ['«Envíalo»', false],
    ['ñEnv', false],
    ['EnvName', false],
    ['processEnv', false],
  ])(
    'E01-REQ-116: the scan takes a type for a whole word, accents included: %s',
    (source, named) => {
      expect(namesPlatformTypes(source)).toBe(named);
    },
  );

  it('E01-REQ-116: only platform/cloudflare names Cloudflare types', () => {
    expect(outsideAdapters().filter((file) => namesPlatformTypes(read(file)))).toEqual([]);
  });

  it('E01-REQ-118: packages, http, features and store use no platform or Node APIs', () => {
    const portable = sources().filter((file) =>
      /^(packages\/|apps\/api\/src\/(http|features|store)\/)/.test(file),
    );
    const found = portable.flatMap((file) =>
      imports(file)
        .filter((s) => s.startsWith('node:') || /platform\//.test(s) || isCloudflareModule(s))
        .map((s) => `${file} imports ${s}`),
    );
    expect(found).toEqual([]);
    expect(portable.filter((file) => namesPlatformTypes(read(file)))).toEqual([]);
  });

  it('E01-REQ-119: features reach data only through query and commitBatch', () => {
    // Vacuous until a feature module exists.
    const features = sources().filter((file) => file.startsWith('apps/api/src/features/'));
    expect(offenders(features, /\.\s*(prepare|batch|exec)\s*\(/)).toEqual([]);
  });

  it('E01-REQ-119: the store contract declares query and commitBatch', () => {
    const contract = code('apps/api/src/store/store.ts');
    expect(contract).toMatch(/\bquery\b/);
    expect(contract).toMatch(/\bcommitBatch\b/);
  });

  it('E01-REQ-123: nothing outside platform reads env or process.env', () => {
    const outside = sources().filter((file) => !file.startsWith('apps/api/src/platform/'));
    const reading =
      /\bprocess\s*\.\s*env\b|\bc\s*\.\s*env\b|(?<!import\.meta\.)\benv\s*(\.\s*[A-Z][A-Z0-9_]*\b|\[)/;
    expect(offenders(outside, reading)).toEqual([]);
  });

  it('E01-REQ-124: http declares the RateLimiter interface and no other limiter', () => {
    const ports = 'apps/api/src/http/platform-ports.ts';
    expect(exists(ports), `${ports} is the canonical path`).toBe(true);
    expect(code(ports)).toMatch(/\b(interface|type)\s+RateLimiter\b/);
    const http = sources().filter((file) => file.startsWith('apps/api/src/http/'));
    const found = http.flatMap((file) =>
      imports(file)
        .filter((s) => /rate-?limit/i.test(s) && !/platform-ports/.test(s))
        .map((s) => `${file} imports ${s}`),
    );
    expect(found).toEqual([]);
  });

  it('E01-REQ-125: only one module of the web, in src/app, sends requests', () => {
    // The service worker is not the page, and it sends no `POST` (R527 of `CONTRACTS-9.2.md`).
    const web = sources().filter(
      (file) => file.startsWith('apps/web/src/') && !file.startsWith('apps/web/src/sw/'),
    );
    const senders = offenders(web, /\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\s*\(/);
    expect(senders, 'the shared API client').toHaveLength(1);
    expect(senders[0]).toMatch(/^apps\/web\/src\/app\//);
    expect(code(senders[0] as string)).toMatch(/['"]POST['"]/);
    expect(offenders(web, /<form[^>]*method\s*=\s*["']?post/i)).toEqual([]);
  });

  it('E01-REQ-125, E09-REQ-25 (R527): `fetch` is called only in the API client and in the service worker', () => {
    const calling = offenders(
      sources().filter((file) => file.startsWith('apps/web/src/')),
      /\bfetch\s*\(/,
    );

    expect(calling.sort()).toEqual(['apps/web/src/app/api-client.ts', 'apps/web/src/sw/sw.ts']);
  });
});

describe('the boundary checks catch what they are for', () => {
  const GLOBAL_ENV = 'export const read = (env: Env): unknown => env;\n';
  const REFERENCED_ENV = `/// <reference path="../../worker-configuration.d.ts" />\n${GLOBAL_ENV}`;

  it('E01-REQ-118: the scan rejects the global Env and any reference directive', () => {
    expect(namesPlatformTypes(GLOBAL_ENV)).toBe(true);
    expect(
      namesPlatformTypes('/// <reference path="../../worker-configuration.d.ts" />\nexport {};\n'),
    ).toBe(true);
    expect(namesPlatformTypes("import type { HttpEnv } from './context';\n")).toBe(false);
  });

  // Biome does not see this form, so this scan is its only gate.
  it('E01-REQ-117: the scan rejects an inline import() type', () => {
    const [specifier] = specifiers("export type Probe = import('cloudflare:workers').Probe;\n");
    expect(isCloudflareModule(specifier ?? '')).toBe(true);
  });

  describe('type check of the portable modules', () => {
    let dir: string;

    // A copy of the layout, so that no probe is ever written inside `src/`.
    beforeAll(() => {
      dir = mkdtempSync(path.join(tmpdir(), 'types-probe-'));
      mkdirSync(path.join(dir, 'apps/api/src/features'), { recursive: true });
      for (const file of ['tsconfig.base.json', 'apps/api/tsconfig.core.json']) {
        copyFileSync(path.join(ROOT, file), path.join(dir, file));
      }
      writeFileSync(path.join(dir, 'apps/api/worker-configuration.d.ts'), 'interface Env {}\n');
    });

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    const typecheck = (content: string) => {
      writeFileSync(path.join(dir, 'apps/api/src/features/probe.ts'), content);
      const tsc = path.join(ROOT, 'apps/api/node_modules/.bin/tsc');
      const project = path.join(dir, 'apps/api/tsconfig.core.json');
      const result = spawnSync(tsc, ['-p', project], { encoding: 'utf8' });
      return { status: result.status, output: `${result.error ?? ''}${result.stdout}` };
    };

    it('E01-REQ-118: a feature that uses the global Env does not compile', () => {
      const control = typecheck('export const probe = 1;\n');
      expect(control.status, control.output).toBe(0);

      const result = typecheck(GLOBAL_ENV);

      expect(result.status).not.toBe(0);
      expect(result.output).toContain("Cannot find name 'Env'");
    });

    it('E01-REQ-118: a reference directive gets past the compiler, so the scan must stop it', () => {
      const result = typecheck(REFERENCED_ENV);
      expect(result.status, result.output).toBe(0);
      expect(namesPlatformTypes(REFERENCED_ENV)).toBe(true);
    });
  });
});
