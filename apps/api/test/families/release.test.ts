/** «Otra familia»: `POST /api/device-pass/release` (E01-REQ-57, 149 and 150). */
import { emptySchema } from '@caromagotchi/contracts/clan';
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
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import {
  createProfile,
  expectCode,
  phoneWithPass,
  redeem,
  release,
  signedInAs,
} from '../support/entry-and-me';
import { expectEvents, passesOf } from '../support/families';
import { rowById, rows, snapshot, update } from '../support/inspect';
import { MINUTE } from '../support/pin-session';
import { seedSession } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { CODE_A, DAY, expectOk, login, PIN, seedWorld, withPass } from '../support/world';

beforeEach(resetDatabase);

describe('releasing the device pass', () => {
  it('E01-REQ-57: answers 200 with an empty object, deletes the session and removes only its cookie', async () => {
    const { phone, session, pass } = await signedInAs('kid');

    const response = await release(phone);

    expect(cookie(response, SESSION)).toMatchObject({
      value: '',
      attributes: cookieAttributes(0),
    });
    expect(setCookies(response).map((c) => c.name)).toEqual([SESSION]);
    expect(await expectOk(response, emptySchema)).toEqual({});
    expect(await rowById('sessions', session.id)).toBeUndefined();
    expect(phone.jar.get(DEVICE), 'the device keeps the cookie, to inherit').toBe(pass.token);
    await expectCode(await phone.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-149: marks the pass as released, without deleting it', async () => {
    const { phone, pass } = await signedInAs('kid');
    phone.app.clock.advance(MINUTE);

    await release(phone);

    expect(await rowById('device_passes', pass.id)).toMatchObject({
      status: 'released',
      ended_at: TEST_NOW + MINUTE,
    });
  });

  it('E01-REQ-149: releases the pass of a browser without a session', async () => {
    const { phone, pass } = await phoneWithPass();

    expect((await release(phone)).status).toBe(200);

    expect((await rowById('device_passes', pass.id))?.status).toBe('released');
  });

  it('E01-REQ-57: without a pass or a session answers 200 and changes nothing', async () => {
    await seedWorld();
    const before = await snapshot();

    for (const browser of [
      newBrowser(),
      new Browser(newBrowser().app, { [DEVICE]: 'A'.repeat(43), [SESSION]: 'B'.repeat(43) }),
    ]) {
      expect(await expectOk(await release(browser), emptySchema)).toEqual({});
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-57, E01-REQ-149: repeating it answers 200 and changes nothing more', async () => {
    const { phone } = await signedInAs('kid');
    await release(phone);
    const before = await snapshot();
    phone.app.clock.advance(DAY);

    expect((await release(phone)).status).toBe(200);

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-149: an annulled pass stays annulled, and the session still ends', async () => {
    const { phone, pass, session } = await signedInAs('kid');
    await update('device_passes', pass.id, { status: 'annulled', ended_at: TEST_NOW - DAY });

    expect((await release(phone)).status).toBe(200);

    expect(await rowById('device_passes', pass.id)).toMatchObject({
      status: 'annulled',
      ended_at: TEST_NOW - DAY,
    });
    expect(await rowById('sessions', session.id)).toBeUndefined();
  });

  it('E01-REQ-57: touches neither other devices nor their sessions', async () => {
    const { world, phone, member } = await signedInAs('kid');
    const tablet = newBrowser();
    const other = await withPass(tablet, world.familyA.id, world.codeA.id);
    const session = await seedSession(member.id, other.id);

    await release(phone);

    expect((await rowById('device_passes', other.id))?.status).toBe('active');
    expect(await rowById('sessions', session.id)).toBeDefined();
  });

  it.each([
    ['a temporary PIN', 'members'],
    ['an expired session', 'sessions'],
  ])('E01-REQ-57: works with %s', async (_name, table) => {
    const { phone, member, session, pass } = await signedInAs('kid');
    if (table === 'members') await update('members', member.id, { pin_temporary: 1 });
    else await update('sessions', session.id, { last_used_at: TEST_NOW - 91 * DAY });

    expect((await release(phone)).status).toBe(200);

    expect(await rowById('sessions', session.id)).toBeUndefined();
    expect((await rowById('device_passes', pass.id))?.status).toBe('released');
  });

  it('E01-REQ-57, E01-REQ-149: records no security event and is not limited per IP address', async () => {
    const { phone } = await signedInAs('kid');
    phone.app.limiter.allow = false;

    expect((await release(phone)).status).toBe(200);

    expect(phone.app.limiter.keys).toEqual([]);
    await expectEvents();
  });
});

describe('a released pass gives no access (E01-REQ-150)', () => {
  /** The browser after «Otra familia», and another that kept a copy of the old pass cookie. */
  async function released() {
    const context = await signedInAs('kid');
    await release(context.phone);
    const copy = new Browser(context.phone.app, { [DEVICE]: context.pass.token });
    return { ...context, copy };
  }

  it('E01-REQ-150: the profile list, a new profile and a login are those of a device without a pass', async () => {
    const { world, copy } = await released();
    const before = await snapshot();

    for (const response of [
      await copy.get('/api/profiles'),
      await createProfile(copy),
      await login(copy, world.kid.id, PIN),
    ]) {
      expect(setCookies(response)).toEqual([]);
      await expectCode(response, 401, 'unauthenticated');
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-150: nothing brings it back: redeeming with its cookie creates another pass', async () => {
    const { world, phone, pass, copy } = await released();
    phone.app.clock.advance(DAY);

    expect((await redeem(phone, CODE_A)).status).toBe(200);

    expect(phone.jar.get(DEVICE)).not.toBe(pass.token);
    expect(await passesOf(world.familyA.id)).toHaveLength(2);
    expect(await rowById('device_passes', pass.id)).toMatchObject({
      status: 'released',
      ended_at: TEST_NOW,
    });
    await expectCode(await copy.get('/api/profiles'), 401, 'unauthenticated');
  });

  it('E01-REQ-150: a pass released while a profile is being created wins', async () => {
    const { pass } = await phoneWithPass();
    const { store } = hookedStore({
      before: () => update('device_passes', pass.id, { status: 'released', ended_at: TEST_NOW }),
    });
    const phone = newBrowser({ store });
    phone.jar.set(DEVICE, pass.token);

    await expectCode(await createProfile(phone), 401, 'unauthenticated');

    expect(await rows('members')).toHaveLength(3);
    expect(await rows('sessions')).toEqual([]);
  });
});
