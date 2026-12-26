import { profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { beforeEach, describe, expect, it } from 'vitest';
import { operatorHeaders } from '../support/app';
import { type Browser, DEVICE, newBrowser, SESSION } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, update } from '../support/inspect';
import { seedDevicePass, seedMember, seedSession } from '../support/seed';
import { DAY, expectOk, seedWorld, withPass } from '../support/world';

beforeEach(resetDatabase);

const names = async (browser: Browser) =>
  (await expectOk(await browser.get('/api/profiles'), profilesResponseSchema)).profiles
    .map((p) => p.displayName)
    .sort();

describe('GET /api/profiles', () => {
  it('E01-REQ-20: lists only id, name and avatar of the active Members of the Family of the pass', async () => {
    const world = await seedWorld();
    await seedMember(world.familyA.id, { name: 'Retirada', retired: true });
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);

    // The schema is strict: a role or a lock state would fail it.
    const body = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);

    const sorted = [...body.profiles].sort((a, b) => a.displayName.localeCompare(b.displayName));
    expect(sorted).toEqual([
      { id: world.admin.id, displayName: 'Alba', avatarId: 'avatar-1' },
      { id: world.kid.id, displayName: 'Bruno', avatarId: 'avatar-1' },
    ]);
  });

  it('E01-REQ-20: the order is by name and does not tell who was created first', async () => {
    const world = await seedWorld();
    await update('members', world.admin.id, { display_name: 'Zoe', display_name_key: 'zoe' });
    // A lower-case name goes by its key: by its text it would go last.
    const last = await seedMember(world.familyA.id, { name: 'ana' });
    await update('members', last.id, { created_at: TEST_NOW + DAY });
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);

    const body = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);

    expect(body.profiles.map((p) => p.displayName)).toEqual(['ana', 'Bruno', 'Zoe']);
  });

  it('E01-REQ-20, E01-REQ-93: a pass of another Family sees only its own', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withPass(phone, world.familyB.id, world.codeB.id);

    expect(await names(phone)).toEqual(['Clara']);
  });

  it.each([
    ['no cookie', async () => {}],
    ['an invented pass', async (b: Browser) => void b.jar.set(DEVICE, 'A'.repeat(43))],
    [
      'an annulled pass',
      async (b: Browser, family: string, code: string) =>
        void b.jar.set(DEVICE, (await seedDevicePass(family, code, 'annulled')).token),
    ],
    [
      'a released pass',
      async (b: Browser, family: string, code: string) =>
        void b.jar.set(DEVICE, (await seedDevicePass(family, code, 'released')).token),
    ],
  ])('E01-REQ-14: answers unauthenticated with %s', async (_name, prepare) => {
    const world = await seedWorld();
    const phone = newBrowser();
    await prepare(phone, world.familyA.id, world.codeA.id);

    await expectEnvelope(await phone.get('/api/profiles'), 401, 'unauthenticated');
  });

  it('E01-REQ-14: neither a session cookie nor the operator secret stands for a pass', async () => {
    const world = await seedWorld();
    const pass = await seedDevicePass(world.familyA.id, world.codeA.id);
    const session = await seedSession(world.kid.id, pass.id);
    const phone = newBrowser();
    phone.jar.set(SESSION, session.token);

    await expectEnvelope(await phone.get('/api/profiles'), 401, 'unauthenticated');
    await expectEnvelope(
      await newBrowser().get('/api/profiles', operatorHeaders()),
      401,
      'unauthenticated',
    );
  });

  it('E01-REQ-19: a pass is still valid just before 180 days without use', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);

    phone.app.clock.advance(180 * DAY - 1);

    expect((await phone.get('/api/profiles')).status).toBe(200);
  });

  it.each([180, 181])('E01-REQ-19: a pass has expired after %i days without use', async (days) => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);

    phone.app.clock.advance(days * DAY);

    await expectEnvelope(await phone.get('/api/profiles'), 401, 'unauthenticated');
  });

  it('E01-REQ-19: using the pass renews its 180 days', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    const pass = await withPass(phone, world.familyA.id, world.codeA.id);

    phone.app.clock.advance(100 * DAY);
    expect((await phone.get('/api/profiles')).status).toBe(200);
    expect((await rowById('device_passes', pass.id))?.last_used_at).toBe(TEST_NOW + 100 * DAY);

    phone.app.clock.advance(100 * DAY);
    expect((await phone.get('/api/profiles')).status).toBe(200);
  });

  it('E01-REQ-91: a Member retired in D1 leaves the list at once', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);
    expect(await names(phone)).toEqual(['Alba', 'Bruno']);

    await update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });

    expect(await names(phone)).toEqual(['Alba']);
  });
});
