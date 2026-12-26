import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { callWorker, testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { createD1Store } from '../support/seams';

describe('GET /api/health', () => {
  it('E01-REQ-01, E01-REQ-148: the Worker entry point answers /api/health with JSON', async () => {
    const response = await callWorker('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type') ?? '').toContain('application/json');
    await expect(response.json()).resolves.toBeTypeOf('object');
  });

  it.each([
    ['/api/health', 200],
    ['/api/does-not-exist', 404],
  ])("E01-REQ-40: %s carries CSP default-src 'self'", async (path, status) => {
    const response = await callWorker(path);

    expect(response.status).toBe(status);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('same-origin');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
  });

  it('E01-REQ-148: reads D1 before answering', async () => {
    const prepare = vi.fn((sql: string) => testEnv.DB.prepare(sql));
    // Deliberate: a D1 with only the method that a read needs.
    const store = createD1Store({ prepare } as unknown as D1Database);

    const response = await buildApp({ store }).request('/api/health');

    expect(response.status).toBe(200);
    expect(prepare).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^SELECT\b.*\bFROM\b/));
  });

  it('E01-REQ-148: does not report healthy when the D1 read fails', async () => {
    const prepare = () => testEnv.DB.prepare('SELECT 1 FROM a_table_that_is_not_migrated');
    // Deliberate: a D1 whose every read fails.
    const store = createD1Store({ prepare } as unknown as D1Database);

    const response = await buildApp({ store }).request('/api/health');

    await expectEnvelope(response, 500, 'internal');
  });

  it('E01-REQ-06: the numbered migrations apply to local D1', async () => {
    const applied = await testEnv.DB.prepare('SELECT name FROM d1_migrations').all();
    expect(testEnv.TEST_MIGRATIONS.length, 'at least one migration').toBeGreaterThan(0);
    expect(applied.results).toHaveLength(testEnv.TEST_MIGRATIONS.length);
  });
});
