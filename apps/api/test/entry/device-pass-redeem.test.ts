import { rateLimitedDetailsSchema } from '@caromagotchi/contracts/auth';
import { emptySchema, resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  Browser,
  cookie,
  cookieAttributes,
  DEVICE,
  DEVICE_MAX_AGE,
  newBrowser,
  SESSION,
  setCookies,
} from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, sha256, snapshot, update } from '../support/inspect';
import { seedFamilyCode } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import {
  CODE_A,
  expectOk,
  resetClanAdmin,
  seedWorld,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

const redeem = (browser: Browser, code: unknown) =>
  browser.post('/api/device-pass/redeem', { code });

describe('POST /api/device-pass/redeem', () => {
  it('E01-REQ-19: grants a device pass for the Family of the code', async () => {
    const world = await seedWorld();
    const phone = newBrowser();

    const response = await redeem(phone, CODE_A);

    expect(await expectOk(response, emptySchema)).toEqual({});
    const passes = await rows('device_passes');
    expect(passes).toHaveLength(1);
    expect(passes[0]).toMatchObject({
      family_id: world.familyA.id,
      family_code_id: world.codeA.id,
      status: 'active',
      ended_at: null,
      created_at: TEST_NOW,
      last_used_at: TEST_NOW,
    });
  });

  it('E01-REQ-88: sends the pass in a __Host-device cookie and removes any session cookie', async () => {
    await seedWorld();

    const response = await redeem(newBrowser(), CODE_A);

    const device = cookie(response, DEVICE);
    expect(device.attributes).toEqual(cookieAttributes(DEVICE_MAX_AGE));
    expect(device.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const session = cookie(response, SESSION);
    expect(session.value).toBe('');
    expect(session.attributes).toEqual(cookieAttributes(0));
  });

  it('E01-REQ-19: stores the pass token only as its SHA-256', async () => {
    await seedWorld();

    const response = await redeem(newBrowser(), CODE_A);

    const { value } = cookie(response, DEVICE);
    const [pass] = await rows('device_passes');
    expect(pass?.token_hash).toBe(await sha256(value));
    expect(Object.values(pass ?? {})).not.toContain(value);
  });

  it.each([
    ['lower case without hyphen', '7k3mq9xw2t'],
    ['with the hyphen', '7K3MQ-9XW2T'],
    ['with spaces', ' 7k3mq 9xw2t '],
    ['with spaces and hyphens', '7K3 MQ-9XW-2T'],
  ])('E01-REQ-19: accepts the code %s', async (_name, typed) => {
    await seedWorld();
    const phone = newBrowser();

    expect((await redeem(phone, typed)).status).toBe(200);
    expect(phone.jar.has(DEVICE)).toBe(true);
  });

  it('E01-REQ-19: reads O as 0, and I and L as 1 (AD-28)', async () => {
    const world = await seedWorld();
    await update('family_codes', world.codeB.id, { status: 'replaced', ended_at: TEST_NOW });
    await seedFamilyCode(world.familyB.id, '01011QRSTV');

    expect((await redeem(newBrowser(), 'oIoLl-qrstv')).status).toBe(200);
  });

  it('E01-REQ-21, E01-REQ-139: malformed, unknown, replaced and annulled codes answer exactly alike', async () => {
    const world = await seedWorld();
    await seedFamilyCode(world.familyA.id, '2222222222', 'replaced');
    await seedFamilyCode(world.familyA.id, '3333333333', 'annulled');
    const before = await snapshot();
    const codes = [
      'corto',
      '7K3MQ9XW2TZ',
      '7K3MQ-9XW2U',
      '7K3MQ_9XW2T',
      '€€€€€€€€€€',
      'ZZZZZZZZZZ',
      '2222222222',
      '3333333333',
    ];

    const answers = [];
    for (const code of codes) {
      const response = await redeem(newBrowser(), code);
      expect(setCookies(response), `no cookie for ${code}`).toEqual([]);
      const { error } = await expectEnvelope(response, 401, 'family_code_invalid');
      const { requestId: _unique, ...rest } = error;
      answers.push({ rest, headers: [...response.headers.keys()].sort() });
    }

    for (const answer of answers) expect(answer).toEqual(answers[0]);
    expect(answers[0]?.rest).toEqual({ code: 'family_code_invalid' });
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['a missing code', {}, ['code']],
    ['an empty code', { code: '' }, ['code']],
    ['a code of 65 characters', { code: 'A'.repeat(65) }, ['code']],
    ['a code that is not text', { code: 1234567890 }, ['code']],
    ['an unknown field', { code: CODE_A, familyId: 'x' }, ['familyId']],
  ])('E01-REQ-19: rejects %s with validation_failed', async (_name, body, fields) => {
    await seedWorld();

    const response = await newBrowser().post('/api/device-pass/redeem', body);

    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual(fields);
    expect(await rows('device_passes')).toEqual([]);
  });

  it('E01-REQ-19: redeeming again releases the previous pass of the browser and closes its session', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    const { pass, session } = await withSession(phone, world.kid, world.codeA.id);

    expect((await redeem(phone, CODE_A)).status).toBe(200);

    expect(await rowById('device_passes', pass.id)).toMatchObject({
      status: 'released',
      ended_at: TEST_NOW,
    });
    expect(await rowById('sessions', session.id)).toBeUndefined();
    expect(phone.jar.get(DEVICE)).not.toBe(pass.token);
    expect(phone.jar.has(SESSION)).toBe(false);
    expect((await rows('device_passes')).filter((p) => p.status === 'active')).toHaveLength(1);
  });

  it('E01-REQ-19: an annulled pass in the cookie stays annulled', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    const pass = await withPass(phone, world.familyA.id, world.codeA.id);
    await update('device_passes', pass.id, { status: 'annulled', ended_at: TEST_NOW });

    expect((await redeem(phone, CODE_A)).status).toBe(200);

    expect((await rowById('device_passes', pass.id))?.status).toBe('annulled');
  });

  it('E01-REQ-19: a client cannot choose its own pass token', async () => {
    await seedWorld();
    const forged = 'A'.repeat(43);
    const phone = newBrowser();
    phone.jar.set(DEVICE, forged);

    expect((await redeem(phone, CODE_A)).status).toBe(200);

    expect(phone.jar.get(DEVICE)).not.toBe(forged);
  });

  // The limit is completed by story 1.4; the contract already lists the answer of this route.
  it('E01-REQ-33: answers rate_limited before looking at the code', async () => {
    await seedWorld();
    const phone = newBrowser();
    phone.app.limiter.allow = false;

    const response = await redeem(phone, CODE_A);

    const envelope = await expectEnvelope(response, 429, 'rate_limited');
    expect(rateLimitedDetailsSchema.parse(envelope.error.details)).toEqual({
      retryAfterSeconds: 60,
    });
    expect(await rows('device_passes')).toEqual([]);
  });

  it('E01-REQ-33: the limit comes before the body («Orden de una petición»)', async () => {
    const phone = newBrowser();
    phone.app.limiter.allow = false;

    await expectEnvelope(await phone.post('/api/device-pass/redeem', {}), 429, 'rate_limited');
  });

  it.each(['replaced', 'annulled'])(
    'E01-REQ-21: a code %s while it is being redeemed answers family_code_invalid',
    async (status) => {
      const world = await seedWorld();
      const { store, guardedBatches } = hookedStore({
        before: () => update('family_codes', world.codeA.id, { status, ended_at: TEST_NOW }),
      });
      const phone = newBrowser({ store });

      const response = await redeem(phone, CODE_A);

      expect(guardedBatches(), 'the redemption commits with a guard').toBeGreaterThan(0);
      await expectEnvelope(response, 401, 'family_code_invalid');
      expect(await rows('device_passes')).toEqual([]);
      expect(phone.jar.has(DEVICE)).toBe(false);
    },
  );

  it('E01-REQ-11, E01-REQ-21: the rescue replacing the code during a redemption wins', async () => {
    await seedWorld();
    const operator = newBrowser();
    let issued: string | undefined;
    const { store } = hookedStore({
      before: async () => {
        const response = await resetClanAdmin(operator, { issueFamilyCode: true });
        issued = (await expectOk(response, resetClanAdminResponseSchema)).familyCode;
      },
    });

    const response = await redeem(newBrowser({ store }), CODE_A);

    await expectEnvelope(response, 401, 'family_code_invalid');
    expect(await rows('device_passes')).toEqual([]);
    expect((await redeem(new Browser(operator.app), issued)).status).toBe(200);
  });

  it('E01-REQ-19: answers conflict after three attempts that lose the race, writing nothing', async () => {
    const world = await seedWorld();
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () =>
        update('family_codes', world.codeA.id, { status: 'replaced', ended_at: TEST_NOW }),
      after: () => update('family_codes', world.codeA.id, { status: 'active', ended_at: null }),
    });

    const response = await redeem(newBrowser({ store }), CODE_A);

    await expectEnvelope(response, 409, 'conflict');
    expect(guardedBatches()).toBe(3);
    expect(await rows('device_passes')).toEqual([]);
  });
});
