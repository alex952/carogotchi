import { meSchema } from '@caromagotchi/contracts/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { operatorHeaders } from '../support/app';
import { Browser, DEVICE, newBrowser, SESSION } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { update } from '../support/inspect';
import { expectOk, OTHER_PIN, seedWorld, withSession } from '../support/world';

beforeEach(resetDatabase);

async function signedIn() {
  const world = await seedWorld();
  const phone = newBrowser();
  return { world, phone, ...(await withSession(phone, world.kid, world.codeA.id)) };
}

const me = async (browser: Browser) => expectOk(await browser.get('/api/me'), meSchema);

describe('GET /api/me', () => {
  it('E01-REQ-91: answers the Member of the session', async () => {
    const { world, phone } = await signedIn();

    expect(await me(phone)).toEqual({
      id: world.kid.id,
      displayName: 'Bruno',
      avatarId: 'avatar-1',
      role: 'member',
      family: { id: world.familyA.id, name: 'Caro Uno' },
      mustChoosePin: false,
    });
  });

  it.each([
    ['no cookie', {}],
    ['only a pass', { [DEVICE]: 'pass' }],
    ['an invented session', { [SESSION]: 'A'.repeat(43) }],
  ])('E01-REQ-14: answers unauthenticated with %s', async (_name, cookies) => {
    const { phone, pass } = await signedIn();
    const sent = DEVICE in cookies ? { [DEVICE]: pass.token } : cookies;

    const response = await new Browser(phone.app, sent).get('/api/me');

    await expectEnvelope(response, 401, 'unauthenticated');
  });

  it('E01-REQ-14: the operator secret is not a session', async () => {
    await seedWorld();

    const response = await newBrowser().get('/api/me', operatorHeaders());

    await expectEnvelope(response, 401, 'unauthenticated');
  });

  it('E01-REQ-89: the stored hash of a token does not work as the token', async () => {
    const { phone, session } = await signedIn();
    const thief = new Browser(phone.app, { [SESSION]: session.token_hash });

    await expectEnvelope(await thief.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-91: a role changed in D1 shows on the next request', async () => {
    const { world, phone } = await signedIn();
    expect((await me(phone)).role).toBe('member');

    await update('members', world.kid.id, { role: 'family_admin' });

    expect((await me(phone)).role).toBe('family_admin');
  });

  it('E01-REQ-91: a Member retired in D1 loses access on the next request', async () => {
    const { world, phone } = await signedIn();
    expect((await phone.get('/api/me')).status).toBe(200);

    await update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });

    await expectEnvelope(await phone.get('/api/me'), 401, 'unauthenticated');
  });

  // `/api/me` looks for the Member again by itself: another route shows that access already does.
  it('E01-REQ-91: a Member retired in D1 has no session on any route', async () => {
    const world = await seedWorld();
    const handler = vi.fn(() => ({ body: {} }));
    const route = { method: 'GET', path: '/api/test/session', action: 'me.read', handler } as const;
    const phone = newBrowser({ routes: [route] });
    await withSession(phone, world.kid, world.codeA.id);
    expect((await phone.get(route.path)).status).toBe(200);

    await update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });

    await expectEnvelope(await phone.get(route.path), 401, 'unauthenticated');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('E01-REQ-91, E01-REQ-24: a PIN made temporary in D1 limits the open session', async () => {
    const { world, phone } = await signedIn();

    await update('members', world.kid.id, { pin_temporary: 1 });

    expect((await me(phone)).mustChoosePin).toBe(true);
  });

  it('E01-REQ-24: a temporary PIN allows only to read who it is, choose another and leave', async () => {
    const world = await seedWorld();
    const handler = vi.fn(() => ({ body: {} }));
    // The action of a story to come: it has the rule that every session action has by default.
    const route = {
      method: 'POST',
      path: '/api/test/session',
      action: 'me.updateProfile',
      handler,
    } as const;
    const phone = newBrowser({ routes: [route] });
    await withSession(phone, world.kid, world.codeA.id);
    await update('members', world.kid.id, { pin_temporary: 1 });

    await expectEnvelope(await phone.post(route.path), 403, 'forbidden');
    expect(handler).not.toHaveBeenCalled();

    expect((await me(phone)).mustChoosePin).toBe(true);
    expect((await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN })).status).toBe(200);
    expect((await phone.post(route.path)).status).toBe(200);
    await update('members', world.kid.id, { pin_temporary: 1 });
    expect((await phone.post('/api/session/logout')).status).toBe(200);
    await expectEnvelope(await phone.post(route.path), 401, 'unauthenticated');
  });

  it('E01-REQ-23: annulling the pass does not close the open session', async () => {
    const { phone, pass } = await signedIn();

    await update('device_passes', pass.id, { status: 'annulled', ended_at: TEST_NOW });

    expect((await phone.get('/api/me')).status).toBe(200);
  });
});
