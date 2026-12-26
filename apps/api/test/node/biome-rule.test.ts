/**
 * Runs the repository's Biome configuration over probe files written to a
 * temporary copy of the layout, so nothing is ever created inside `src/`.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { exists, ROOT, walk } from '../support/repo';

let dir: string;

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'biome-probe-'));
  // Root and nested Biome configuration, plus any plugin files.
  const config = ['', 'apps', 'packages']
    .flatMap((base) =>
      base === ''
        ? ['biome.json', 'biome.jsonc'].filter(exists).concat(walk('biome-plugins'))
        : walk(base),
    )
    .filter((file) => /(^|\/)biome\.jsonc?$|\.grit$/.test(file));
  for (const file of config) {
    mkdirSync(path.join(dir, path.dirname(file)), { recursive: true });
    copyFileSync(path.join(ROOT, file), path.join(dir, file));
  }
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function lint(file: string, content: string) {
  const target = path.join(dir, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
  const biome = path.join(ROOT, 'node_modules/.bin/biome');
  const result = spawnSync(biome, ['lint', '--vcs-enabled=false', file], {
    cwd: dir,
    encoding: 'utf8',
  });
  rmSync(target);
  return { status: result.status, output: `${result.error ?? ''}${result.stdout}${result.stderr}` };
}

const probes: ReadonlyArray<[string, string]> = [
  ['cloudflare:workers', "import { env } from 'cloudflare:workers';\nexport const probe = env;\n"],
  [
    '@cloudflare/workers-types',
    "import type { D1Database } from '@cloudflare/workers-types';\nexport type Probe = D1Database;\n",
  ],
];

const forbidden = [
  'apps/api/src/features/clan/probe.ts',
  'apps/api/src/http/probe.ts',
  'apps/api/src/store/probe.ts',
  'packages/contracts/src/probe.ts',
  'apps/web/src/app/probe.ts',
];

describe.each(probes)('Biome rule for %s', (_specifier, content) => {
  it.each(forbidden)('E01-REQ-117: fails the lint in %s', (file) => {
    const control = lint(file, 'export const probe = 1;\n');
    expect(control.status, `control without the import: ${control.output}`).toBe(0);

    const result = lint(file, content);

    expect(result.status, result.output).not.toBe(0);
    expect(result.output).toMatch(/cloudflare/i);
  });

  it('E01-REQ-117: allows it inside platform/cloudflare', () => {
    const result = lint('apps/api/src/platform/cloudflare/probe.ts', content);
    expect(result.status, result.output).toBe(0);
  });
});

describe('Biome rule gaps', () => {
  const [, cloudflareImport] = probes[0] as [string, string];

  it('E01-REQ-117: a *.config.ts inside src is not a build configuration', () => {
    const inSource = lint('apps/api/src/features/clan/probe.config.ts', cloudflareImport);
    expect(inSource.status, inSource.output).not.toBe(0);

    const real = lint('apps/web/vite.config.ts', cloudflareImport);
    expect(real.status, real.output).toBe(0);
  });

  it.each([
    ['apps/api/src/features/clan/probe.ts', '../../platform/cloudflare/d1-store'],
    ['apps/api/src/http/probe.ts', '../platform/cloudflare/d1-store'],
    ['apps/api/src/store/probe.ts', '../platform/cloudflare/d1-store'],
    ['packages/contracts/src/probe.ts', '../../../apps/api/src/platform/cloudflare/d1-store'],
  ])('E01-REQ-116: %s cannot import the platform adapters', (file, specifier) => {
    const result = lint(file, `import { probe } from '${specifier}';\nexport const x = probe;\n`);
    expect(result.status, result.output).not.toBe(0);
    expect(result.output).toContain('AD-22');
  });

  it('E01-REQ-124: http still imports its own platform-ports', () => {
    const result = lint(
      'apps/api/src/http/probe.ts',
      "import type { AppConfig } from './platform-ports';\nexport type Probe = AppConfig;\n",
    );
    expect(result.status, result.output).toBe(0);
  });
});
