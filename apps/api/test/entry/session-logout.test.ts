import { emptySchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  Browser,
  cookie,
  cookieAttributes,
  DEVICE,
  newBrowser,
  SESSION,
  setCookies,
} from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, snapshotExceptPassRenewal, update } from '../support/inspect';
import { expectOk, seedWorld, withSession } from '../support/world';

beforeEach(resetDatabase);

async function signedIn() {
  const world = await seedWorld();
  const phone = newBrowser();
  return { world, phone, ...(await withSession(phone, world.kid, world.codeA.id)) };
}

describe('POST /api/session/logout', () => {
  it('E01-REQ-35: deletes the session and removes its cookie', async () => {
    const { phone, session } = await signedIn();

    const response = await phone.post('/api/session/logout');

    const removed = cookie(response, SESSION);
    expect(removed.value).toBe('');
    expect(removed.attributes).toEqual(cookieAttributes(0));
    expect(await expectOk(response, emptySchema)).toEqual({});
    expect(await rowById('sessions', session.id)).toBeUndefined();
    const stale = new Browser(phone.app, { [SESSION]: session.token });
    await expectEnvelope(await stale.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-35: keeps the device pass', async () => {
    const { phone, pass } = await signedIn();

    const response = await phone.post('/api/session/logout');

    for (const sent of setCookies(response).filter((c) => c.name === DEVICE)) {
      expect(sent.value).toBe(pass.token);
      expect(sent.attributes).not.toContain('max-age=0');
    }
    expect((await rowById('device_passes', pass.id))?.status).toBe('active');
    expect((await phone.get('/api/profiles')).status).toBe(200);
  });

  it('E01-REQ-35: closes only the session of this browser', async () => {
    const { world, phone } = await signedIn();
    const tablet = new Browser(phone.app);
    await withSession(tablet, world.kid, world.codeA.id);

    await phone.post('/api/session/logout');

    expect((await tablet.get('/api/me')).status).toBe(200);
    expect(await rows('sessions')).toHaveLength(1);
  });

  it('E01-REQ-35: repeating it, or calling it without a session, answers 200 and changes nothing', async () => {
    const { phone, session } = await signedIn();
    await phone.post('/api/session/logout');
    const before = await snapshotExceptPassRenewal();
    const stale = new Browser(phone.app, { [SESSION]: session.token });

    for (const browser of [phone, stale, new Browser(phone.app)]) {
      expect(await expectOk(await browser.post('/api/session/logout'), emptySchema)).toEqual({});
    }
    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it('E01-REQ-35, E01-REQ-24: works while the PIN is temporary', async () => {
    const { world, phone } = await signedIn();
    await update('members', world.kid.id, { pin_temporary: 1 });

    expect((await phone.post('/api/session/logout')).status).toBe(200);

    expect(await rows('sessions')).toEqual([]);
  });

  it('E01-REQ-35: rejects a body with fields, without closing the session', async () => {
    const { phone } = await signedIn();

    const response = await phone.post('/api/session/logout', { all: true });

    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual(['all']);
    expect(await rows('sessions')).toHaveLength(1);
  });
});
