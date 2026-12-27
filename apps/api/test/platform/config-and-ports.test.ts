import { describe, expect, it } from 'vitest';
import { loadAppConfig } from '../support/seams';

const valid = { PUBLIC_ORIGIN: 'https://olivos.example.test', AUTH_PEPPER: '0'.repeat(64) };

describe('AppConfig', () => {
  it('E01-REQ-122: builds from a complete environment', () => {
    expect(loadAppConfig(valid).publicOrigin).toBe(valid.PUBLIC_ORIGIN);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not a URL', 'caromagotchi'],
    ['not http(s)', 'ftp://x'],
  ])('E01-REQ-122: refuses to start when PUBLIC_ORIGIN is %s', (_case, origin) => {
    // Control: only PUBLIC_ORIGIN differs from a valid environment.
    expect(() => loadAppConfig(valid)).not.toThrow();
    expect(() => loadAppConfig({ ...valid, PUBLIC_ORIGIN: origin })).toThrow('PUBLIC_ORIGIN');
  });
});
