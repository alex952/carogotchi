import { describe, expect, it } from 'vitest';
import { loadAppConfig } from './app-config';

describe('loadAppConfig', () => {
  it.each([{}, { PUBLIC_ORIGIN: 'example.com' }, { PUBLIC_ORIGIN: 'https://example.com/' }])(
    'rejects %o',
    (env) => expect(() => loadAppConfig(env)).toThrow(),
  );

  it('accepts an origin', () => {
    expect(loadAppConfig({ PUBLIC_ORIGIN: 'https://example.com' })).toEqual({
      publicOrigin: 'https://example.com',
    });
  });
});
