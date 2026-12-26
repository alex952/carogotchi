/** What a whole journey leaves behind: no code, PIN, token or secret in clear. */
import { bootstrapResponseSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import ci from '../../../../.github/workflows/ci.yml?raw';
import wrangler from '../../wrangler.jsonc?raw';
import { buildApp } from '../support/app';
import { DEVICE, newBrowser, SESSION } from '../support/browser';
import { resetDatabase } from '../support/database';
import { everyStoredValue, expectedCodeHmac, expectedPinHmac } from '../support/inspect';
import { TEST_SECRETS } from '../support/secrets';
import { bootstrap, login, pinOtherThan } from '../support/world';

beforeEach(resetDatabase);

async function journey() {
  const response = await bootstrap(newBrowser());
  expect(response.status).toBe(201);
  const issued = bootstrapResponseSchema.parse(await response.json());
  const phone = newBrowser();
  expect((await phone.post('/api/device-pass/redeem', { code: issued.familyCode })).status).toBe(
    200,
  );
  expect((await login(phone, issued.memberId, issued.temporaryPin)).status).toBe(200);
  const newPin = pinOtherThan(issued.temporaryPin);
  expect((await phone.post('/api/me/pin/choose', { newPin })).status).toBe(200);
  const tokens = [phone.jar.get(DEVICE) as string, phone.jar.get(SESSION) as string];
  return { issued, newPin, tokens };
}

describe('stored state after the first entry', () => {
  it('E01-REQ-22, E01-REQ-27, E01-REQ-89: holds no code, PIN or token in clear', async () => {
    const { issued, newPin, tokens } = await journey();

    const values = await everyStoredValue();

    expect(values.length).toBeGreaterThan(0);
    const bare = issued.familyCode.replace('-', '');
    for (const secret of [issued.familyCode, bare, ...tokens]) {
      expect(values.filter((v) => v.includes(secret))).toEqual([]);
    }
    for (const pin of [issued.temporaryPin, newPin]) expect(values).not.toContain(pin);
  });

  it('E01-REQ-144: holds neither the pepper nor the operator secret', async () => {
    await journey();

    const values = await everyStoredValue();

    for (const secret of Object.values(TEST_SECRETS)) {
      expect(values.filter((v) => v.toLowerCase().includes(secret))).toEqual([]);
    }
  });

  it('E01-REQ-144: wrangler.jsonc declares no secret as a variable', () => {
    expect(wrangler).not.toMatch(/"(AUTH_PEPPER|OPERATOR_TOKEN)"/);
    expect(wrangler).not.toContain(TEST_SECRETS.AUTH_PEPPER);
  });

  it.each([undefined, '', 'abc', 'z'.repeat(64)])(
    'E01-REQ-144: the app does not start with the pepper %j',
    (AUTH_PEPPER) => {
      expect(() => buildApp({ env: { AUTH_PEPPER } })).toThrow();
    },
  );

  // Decision: CI never bootstraps `preview` and holds no operator token.
  it('E01-REQ-151: CI neither holds the operator secret nor calls an operator route', () => {
    expect(ci).not.toMatch(/OPERATOR_TOKEN|\/api\/operator\//);
  });

  // Self-check of the helpers against the test vectors of AD-27.
  it('E01-REQ-22, E01-REQ-27: the expected constructions match the vectors of the design', async () => {
    expect(await expectedCodeHmac('7K3MQ-9XW2T')).toBe(
      'd20edd225dc3f98b9cb7583c2f36a997378be25d0c8d1dc8d4c15819b8df0bd1',
    );
    expect(
      await expectedPinHmac(
        '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
        '00112233445566778899aabbccddeeff',
        '4071',
      ),
    ).toBe('4e880131386752216b671247d08078897c7530156c250510792ff1841a88358d');
  });
});
