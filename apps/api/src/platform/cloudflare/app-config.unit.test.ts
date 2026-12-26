import { describe, expect, it } from 'vitest';
import { loadAppConfig } from './app-config';

const PUBLIC_ORIGIN = 'https://example.com';
const AUTH_PEPPER = 'ab'.repeat(32);

describe('loadAppConfig', () => {
  it.each([
    ['PUBLIC_ORIGIN', undefined],
    ['PUBLIC_ORIGIN', 'example.com'],
    ['PUBLIC_ORIGIN', 'https://example.com/'],
    ['AUTH_PEPPER', undefined],
    ['AUTH_PEPPER', 'ab'.repeat(31)],
    ['AUTH_PEPPER', 'zz'.repeat(32)],
    ['OPERATOR_TOKEN', ''],
    ['OPERATOR_TOKEN', 'short-secret'],
  ])('rejects %s = %o, naming it without its value', (name, value) => {
    const load = () => loadAppConfig({ PUBLIC_ORIGIN, AUTH_PEPPER, [name]: value });
    expect(load).toThrow(name);
    if (name !== 'PUBLIC_ORIGIN' && value) expect(load).not.toThrow(value);
  });

  it('accepts an environment with and without an operator token', () => {
    const config = { publicOrigin: PUBLIC_ORIGIN, authPepper: AUTH_PEPPER };
    expect(loadAppConfig({ PUBLIC_ORIGIN, AUTH_PEPPER })).toEqual(config);

    const OPERATOR_TOKEN = 'cd'.repeat(32);
    expect(loadAppConfig({ PUBLIC_ORIGIN, AUTH_PEPPER, OPERATOR_TOKEN })).toEqual({
      ...config,
      operatorToken: OPERATOR_TOKEN,
    });
  });
});
