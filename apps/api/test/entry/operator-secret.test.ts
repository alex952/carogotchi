import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { operatorHeaders } from '../support/app';
import { newBrowser, ORIGIN } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { snapshot } from '../support/inspect';
import { TEST_SECRETS } from '../support/secrets';
import { BOOTSTRAP, bootstrap, seedWorld, withSession } from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

const ROUTES = [
  ['/api/operator/bootstrap', BOOTSTRAP],
  ['/api/operator/reset-clan-admin', { issueFamilyCode: true }],
] as const;

const token = TEST_SECRETS.OPERATOR_TOKEN;
const WRONG: ReadonlyArray<[string, Record<string, string>]> = [
  ['no Authorization header', {}],
  ['another token', { authorization: `Bearer ${'0'.repeat(64)}` }],
  ['a prefix of the token', { authorization: `Bearer ${token.slice(0, -1)}` }],
  ['the token and one more character', { authorization: `Bearer ${token}0` }],
  ['the token under another scheme', { authorization: `Basic ${token}` }],
  ['the token without a scheme', { authorization: token }],
  ['an empty bearer', { authorization: 'Bearer ' }],
  ['the pepper as token', { authorization: `Bearer ${TEST_SECRETS.AUTH_PEPPER}` }],
];

describe.each(ROUTES)('%s', (path, body) => {
  it.each(WRONG)('E01-REQ-10: answers not_found to %s and writes nothing', async (_n, headers) => {
    await seedWorld();
    const before = await snapshot();

    const response = await newBrowser().post(path, body, headers);

    await expectEnvelope(response, 404, 'not_found');
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-09: answers not_found when OPERATOR_TOKEN is not configured', async () => {
    const operator = newBrowser({ env: { OPERATOR_TOKEN: undefined } });

    for (const headers of [{}, operatorHeaders(), { authorization: 'Bearer undefined' }]) {
      await expectEnvelope(await operator.post(path, body, headers), 404, 'not_found');
    }
    expect(Object.values(await snapshot()).flat()).toEqual([]);
  });

  it('E01-REQ-10: compares the secret with crypto.subtle.verify, right or wrong (AD-27)', async () => {
    const verify = vi.spyOn(crypto.subtle, 'verify');

    for (const sent of [token, '0'.repeat(64)]) {
      verify.mockClear();
      await newBrowser().post(path, body, operatorHeaders(sent));
      expect(
        verify,
        `with ${sent === token ? 'the right' : 'a wrong'} secret`,
      ).toHaveBeenCalledOnce();
    }
  });

  it('E01-REQ-10: a session of the clan admin does not identify the operator', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withSession(phone, world.admin, world.codeA.id);
    const before = await snapshot();

    await expectEnvelope(await phone.post(path, body), 404, 'not_found');
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-10: the secret is checked before the Origin, the limit and the body', async () => {
    const { app } = newBrowser();
    app.limiter.allow = false;

    const response = await app.request(path, {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
      body: 'not json',
    });

    await expectEnvelope(response, 404, 'not_found');
  });

  it.each([
    ['without Origin', {}],
    ['with a foreign Origin', { origin: 'https://evil.example' }],
  ])('E01-REQ-16: rejects the operator %s', async (_name, origin) => {
    await seedWorld();
    const before = await snapshot();
    const { app } = newBrowser();

    const response = await app.request(path, {
      method: 'POST',
      headers: { ...operatorHeaders(), 'content-type': 'application/json', ...origin },
      body: JSON.stringify(body),
    });

    await expectEnvelope(response, 403, 'forbidden');
    expect(await snapshot()).toEqual(before);
  });
});

describe('the Bearer scheme', () => {
  it('E01-REQ-07: is accepted in any case', async () => {
    const response = await newBrowser().post('/api/operator/bootstrap', BOOTSTRAP, {
      authorization: `bearer ${token}`,
      origin: ORIGIN,
    });

    expect(response.status).toBe(201);
  });

  it('E01-REQ-09: the Clan cannot be started by an app without a secret, but can by one with it', async () => {
    const without = newBrowser({ env: { OPERATOR_TOKEN: undefined } });
    await expectEnvelope(await bootstrap(without), 404, 'not_found');

    expect((await bootstrap(newBrowser())).status).toBe(201);
  });
});
