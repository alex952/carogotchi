/** The ports of a worktree: those of always unless it chooses others. */
import { describe, expect, it } from 'vitest';
import { localPorts } from '../../../web/local-ports.ts';
import { read, walk } from '../support/repo';

describe('the local ports', () => {
  it('are 5173 and 4173 when nobody chooses, as in CI', () => {
    expect(localPorts({})).toEqual({ dev: 5173, preview: 4173 });
    expect(localPorts({ CARO_DEV_PORT: '', CARO_PREVIEW_PORT: '' })).toEqual({
      dev: 5173,
      preview: 4173,
    });
    expect(read('.github/workflows/ci.yml')).not.toMatch(/CARO_\w+_PORT/);
  });

  it('can each be chosen', () => {
    expect(localPorts({ CARO_DEV_PORT: '5273' })).toEqual({ dev: 5273, preview: 4173 });
    expect(localPorts({ CARO_DEV_PORT: '5273', CARO_PREVIEW_PORT: '4273' })).toEqual({
      dev: 5273,
      preview: 4273,
    });
  });

  it.each(['port', '80', '70000', '5273.5'])('refuse %j, saying which one is wrong', (value) => {
    expect(() => localPorts({ CARO_PREVIEW_PORT: value })).toThrow('CARO_PREVIEW_PORT');
  });

  it('refuse one port for both servers', () => {
    expect(() => localPorts({ CARO_DEV_PORT: '4173' })).toThrow('different');
  });

  it('are the ones that the server and the browser tests use, without a number of their own', () => {
    for (const file of ['apps/web/vite.config.ts', 'e2e/support/local-server.ts']) {
      expect(read(file), file).toContain('readLocalPorts()');
      expect(read(file), file).not.toMatch(/\b[45]173\b/);
    }
    expect(read('e2e/playwright.config.ts')).not.toMatch(/\b[45]173\b/);
  });

  it('are followed by every browser test, which goes to the server of its own worker', () => {
    const specs = walk('e2e/specs');
    expect(specs.length).toBeGreaterThan(0);
    for (const file of specs) {
      expect(read(file), file).toContain("from '../support/test'");
      expect(read(file), file).not.toContain("from '@playwright/test'");
    }
  });
});
