import { meSchema } from '@caromagotchi/contracts/auth';
import { resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, newBrowser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import {
  expectedCodeHmac,
  expectedPinHmac,
  rowById,
  rows,
  snapshot,
  update,
} from '../support/inspect';
import { hookedStore } from '../support/store-hooks';
import {
  CODE_A,
  DAY,
  expectOk,
  login,
  PIN,
  resetClanAdmin,
  seedWorld,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

const reset = async (browser: Browser, body: unknown = {}) =>
  expectOk(await resetClanAdmin(browser, body), resetClanAdminResponseSchema);

describe('POST /api/operator/reset-clan-admin', () => {
  it('E01-REQ-11: gives the clan admin a new temporary PIN and returns nothing else', async () => {
    const world = await seedWorld();

    const body = await reset(newBrowser());

    expect(Object.keys(body)).toEqual(['temporaryPin']);
    const admin = await rowById('members', world.admin.id);
    expect(admin).toMatchObject({ pin_temporary: 1, role: 'clan_admin', status: 'active' });
    expect(admin?.pin_salt).not.toBe(world.admin.pin_salt);
    expect(admin?.pin_hmac).toBe(
      await expectedPinHmac(world.admin.id, String(admin?.pin_salt), body.temporaryPin),
    );
    expect(await rows('family_codes')).toHaveLength(2);
    expect((await rowById('family_codes', world.codeA.id))?.status).toBe('active');
  });

  it('E01-REQ-11: closes every session of the clan admin and no one else’s', async () => {
    const world = await seedWorld();
    const app = newBrowser().app;
    const phone = new Browser(app);
    const tablet = new Browser(app);
    const kid = new Browser(app);
    await withSession(phone, world.admin, world.codeA.id);
    await withSession(tablet, world.admin, world.codeA.id);
    await withSession(kid, world.kid, world.codeA.id);
    const passes = await rows('device_passes');

    await reset(new Browser(app));

    await expectEnvelope(await phone.get('/api/me'), 401, 'unauthenticated');
    await expectEnvelope(await tablet.get('/api/me'), 401, 'unauthenticated');
    expect((await kid.get('/api/me')).status).toBe(200);
    expect((await rows('sessions')).map((s) => s.member_id)).toEqual([world.kid.id]);
    expect((await rows('device_passes')).map((p) => p.status)).toEqual(passes.map((p) => p.status));
  });

  it('E01-REQ-11, E01-REQ-24: the old PIN stops working and the new one forces a choice', async () => {
    const world = await seedWorld();
    const app = newBrowser().app;
    const phone = new Browser(app);
    await withSession(phone, world.admin, world.codeA.id);

    let body = await reset(new Browser(app));
    // The draw is uniform: take another if it happens to be the old PIN.
    while (body.temporaryPin === PIN) body = await reset(new Browser(app));

    await expectEnvelope(await login(phone, world.admin.id, PIN), 401, 'pin_incorrect');
    const me = await expectOk(await login(phone, world.admin.id, body.temporaryPin), meSchema);
    expect(me.mustChoosePin).toBe(true);
  });

  it('E01-REQ-11: each call replaces the PIN and the last one is valid', async () => {
    const world = await seedWorld();
    const app = newBrowser().app;
    const operator = new Browser(app);
    await reset(operator);
    const last = await reset(operator);

    const admin = await rowById('members', world.admin.id);
    expect(admin?.pin_hmac).toBe(
      await expectedPinHmac(world.admin.id, String(admin?.pin_salt), last.temporaryPin),
    );
  });

  it('E01-REQ-11: also unblocks the profile of the clan admin', async () => {
    const world = await seedWorld();
    await update('members', world.admin.id, {
      pin_failed_count: 11,
      pin_locked_until: TEST_NOW + DAY,
    });

    await reset(newBrowser());

    expect(await rowById('members', world.admin.id)).toMatchObject({
      pin_failed_count: 0,
      pin_locked_until: null,
    });
  });

  it('E01-REQ-11, E01-REQ-22: with issueFamilyCode it replaces the code of the admin’s Family', async () => {
    const world = await seedWorld();
    const app = newBrowser().app;
    const phone = new Browser(app);
    await withSession(phone, world.admin, world.codeA.id);
    const operator = new Browser(app);

    const body = await reset(operator, { issueFamilyCode: true });

    const code = body.familyCode as string;
    expect(code, 'familyCode in the response').toBeDefined();
    const codes = await rows('family_codes');
    expect(codes).toHaveLength(3);
    expect(await rowById('family_codes', world.codeA.id)).toMatchObject({
      status: 'replaced',
      ended_at: TEST_NOW,
    });
    expect((await rowById('family_codes', world.codeB.id))?.status).toBe('active');
    const issued = codes.find((c) => c.id !== world.codeA.id && c.family_id === world.familyA.id);
    expect(issued).toMatchObject({ status: 'active', code_hmac: await expectedCodeHmac(code) });

    await expectEnvelope(
      await new Browser(app).post('/api/device-pass/redeem', { code: CODE_A }),
      401,
      'family_code_invalid',
    );
    expect((await new Browser(app).post('/api/device-pass/redeem', { code })).status).toBe(200);
    // Replacing keeps the passes already granted.
    expect((await phone.get('/api/profiles')).status).toBe(200);
  });

  it('E01-REQ-11: with issueFamilyCode it issues a code when the Family has none', async () => {
    const world = await seedWorld();
    await update('family_codes', world.codeA.id, { status: 'annulled', ended_at: TEST_NOW });

    const body = await reset(newBrowser(), { issueFamilyCode: true });

    const response = await newBrowser().post('/api/device-pass/redeem', { code: body.familyCode });
    expect(response.status).toBe(200);
    expect((await rowById('family_codes', world.codeA.id))?.status).toBe('annulled');
  });

  it('E01-REQ-11: without a Clan it answers state_changed and writes nothing', async () => {
    await expectEnvelope(await resetClanAdmin(newBrowser()), 409, 'state_changed');

    expect(Object.values(await snapshot()).flat()).toEqual([]);
  });

  it.each([
    ['a wrong type', { issueFamilyCode: 'yes' }, ['issueFamilyCode']],
    ['an unknown field', { memberId: 'x' }, ['memberId']],
    ['a body that is not an object', 'reset', []],
  ])('E01-REQ-11: rejects %s with validation_failed', async (_name, request, fields) => {
    await seedWorld();
    const before = await snapshot();

    const response = await resetClanAdmin(newBrowser(), request);

    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual(fields);
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-11: answers conflict after three attempts that lose the race, writing nothing', async () => {
    const world = await seedWorld();
    let version = 1;
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => update('members', world.admin.id, { version: ++version }),
    });

    const response = await resetClanAdmin(newBrowser({ store }));

    await expectEnvelope(response, 409, 'conflict');
    expect(guardedBatches()).toBe(3);
    expect((await rowById('members', world.admin.id))?.pin_hmac).toBe(world.admin.pin_hmac);
  });

  it('E01-REQ-11: with issueFamilyCode it also guards the Family, and writes nothing when it loses', async () => {
    const world = await seedWorld();
    let version = 1;
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => update('families', world.familyA.id, { version: ++version }),
    });

    const response = await resetClanAdmin(newBrowser({ store }), { issueFamilyCode: true });

    await expectEnvelope(response, 409, 'conflict');
    expect(guardedBatches()).toBe(3);
    expect(await rowById('members', world.admin.id)).toMatchObject(world.admin);
    expect(await rows('family_codes')).toHaveLength(2);
    expect((await rowById('family_codes', world.codeA.id))?.status).toBe('active');
  });
});
