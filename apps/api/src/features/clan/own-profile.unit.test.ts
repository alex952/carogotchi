import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, newBrowser } from '../../../test/support/browser';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { sessionsOf, signInAs } from '../../../test/support/families';
import { expectedPinHmac, rowById, rows, update } from '../../../test/support/inspect';
import { outcome } from '../../../test/support/pin-session';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { login, OTHER_PIN, PIN, seedWorld, THIRD_PIN } from '../../../test/support/world';

beforeEach(resetDatabase);

async function signedIn(options: Parameters<typeof newBrowser>[0] = {}) {
  const world = await seedWorld();
  const phone = newBrowser(options);
  // A stale PIN, so that writing it shows.
  const { session } = await signInAs(phone, world.kid, world.codeA.id, 'stale');
  return { world, phone, session };
}

const verify = (browser: Browser, pin: string) => browser.post('/api/me/pin/verify', { pin });
const change = (browser: Browser, currentPin: string, newPin: string) =>
  browser.post('/api/me/pin/change', { currentPin, newPin });
const errorOf = async (response: Response) =>
  (await response.json<{ error: { code: string; details?: unknown } }>()).error;

describe('my name and my avatar', () => {
  const save = (browser: Browser, changes: object) => browser.post('/api/me/profile', changes);

  it('changes only what it receives, and the list of profiles shows it', async () => {
    const { world, phone } = await signedIn();

    expect(await (await save(phone, { displayName: ' Bruno  B ' })).json()).toMatchObject({
      id: world.kid.id,
      displayName: 'Bruno B',
      avatarId: 'avatar-1',
    });
    expect(await (await save(phone, { avatarId: 'avatar-5' })).json()).toMatchObject({
      displayName: 'Bruno B',
      avatarId: 'avatar-5',
    });

    const { profiles } = await (await phone.get('/api/profiles')).json<{ profiles: object[] }>();
    expect(profiles).toContainEqual({
      id: world.kid.id,
      displayName: 'Bruno B',
      avatarId: 'avatar-5',
    });
    expect(await rows('security_events')).toEqual([]);
  });

  it('accepts the own name in another case, not that of another active Member', async () => {
    const { world, phone } = await signedIn();
    await seedMember(world.familyA.id, { name: 'Dora', retired: true });

    expect(await outcome(await save(phone, { displayName: 'BRUNO' }))).toBe('ok');
    expect(await outcome(await save(phone, { displayName: 'alba' }))).toBe('name_taken');
    expect(await outcome(await save(phone, { displayName: 'Dora' }))).toBe('ok');
  });

  it('decides again when somebody takes the name in between', async () => {
    let familyId = '';
    const { store } = hookedStore({ before: () => seedMember(familyId, { name: 'Dora' }) });
    const { world, phone } = await signedIn({ store });
    familyId = world.familyA.id;

    expect(await outcome(await save(phone, { displayName: 'Dora' }))).toBe('name_taken');
    expect((await rowById('members', world.kid.id))?.display_name).toBe('Bruno');
  });

  it('saves nothing for whoever is retired in between', async () => {
    let kid = '';
    const { store } = hookedStore({
      before: () => update('members', kid, { status: 'retired', pin_hmac: null, pin_salt: null }),
    });
    const { world, phone } = await signedIn({ store });
    kid = world.kid.id;

    expect(await outcome(await save(phone, { displayName: 'Dora' }))).toBe('unauthenticated');
    expect((await rowById('members', kid))?.display_name).toBe('Bruno');
  });
});

describe('the PIN inside a session', () => {
  it('counts the failures of the session only, without a warning, and the fifth closes it', async () => {
    const { world, phone, session } = await signedIn();

    for (const attempt of [verify(phone, OTHER_PIN), change(phone, OTHER_PIN, THIRD_PIN)]) {
      const { code, details } = await errorOf(await attempt);
      expect([code, details]).toEqual(['pin_incorrect', undefined]);
    }
    for (let failures = 3; failures <= 4; failures += 1) {
      const { code, details } = await errorOf(await verify(phone, OTHER_PIN));
      expect([code, details]).toEqual(['pin_incorrect', undefined]);
    }
    expect((await rowById('sessions', session.id))?.pin_failed_count).toBe(4);

    const { code, details } = await errorOf(await change(phone, OTHER_PIN, THIRD_PIN));
    expect([code, details]).toEqual(['unauthenticated', undefined]);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await rowById('members', world.kid.id)).toMatchObject({
      pin_failed_count: 0,
      pin_locked_until: null,
    });
    expect(await outcome(await login(phone, world.kid.id, PIN))).toBe('ok');
  });

  it('the right one, also at the fifth attempt, starts the count again', async () => {
    const { phone, session } = await signedIn();
    await update('sessions', session.id, { pin_failed_count: 4 });

    expect(await outcome(await verify(phone, PIN))).toBe('ok');

    expect(await rowById('sessions', session.id)).toMatchObject({
      pin_failed_count: 0,
      pin_verified_at: TEST_NOW,
    });
  });

  it('of many wrong ones at once, four are told so and the session is closed', async () => {
    const { world, phone } = await signedIn();
    const attempts = Array.from({ length: 8 }, () =>
      verify(new Browser(phone.app, Object.fromEntries(phone.jar)), OTHER_PIN),
    );

    const codes = await Promise.all((await Promise.all(attempts)).map(outcome));

    expect(codes.filter((code) => code === 'pin_incorrect').length).toBeLessThanOrEqual(4);
    expect(codes.filter((code) => code === 'ok')).toEqual([]);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('does not touch a profile that waits', async () => {
    const { world, phone } = await signedIn();
    const lock = { pin_failed_count: 10, pin_locked_until: null };
    await update('members', world.kid.id, lock);

    expect(await outcome(await change(phone, PIN, OTHER_PIN))).toBe('ok');

    expect(await rowById('members', world.kid.id)).toMatchObject(lock);
  });
});

describe('changing my PIN', () => {
  it('keeps only the session that changes it', async () => {
    const { world, phone, session } = await signedIn();
    const tablet = new Browser(phone.app);
    await signInAs(tablet, world.kid, world.codeA.id);
    await update('sessions', session.id, { pin_failed_count: 2 });

    expect(await outcome(await change(phone, PIN, OTHER_PIN))).toBe('ok');

    const row = await rowById('members', world.kid.id);
    expect(row?.pin_salt).not.toBe(world.kid.pin_salt);
    expect(row?.pin_hmac).toBe(
      await expectedPinHmac(world.kid.id, String(row?.pin_salt), OTHER_PIN),
    );
    expect(await sessionsOf(world.kid.id)).toMatchObject([
      { id: session.id, pin_failed_count: 0, pin_verified_at: TEST_NOW },
    ]);
    expect(await outcome(await tablet.get('/api/me'))).toBe('unauthenticated');
  });

  it('refuses a weak PIN without counting an attempt, even with a wrong current one', async () => {
    const { phone, session } = await signedIn();

    expect(await outcome(await change(phone, OTHER_PIN, '1234'))).toBe('pin_too_weak');

    expect((await rowById('sessions', session.id))?.pin_failed_count).toBe(0);
  });

  it('counts one attempt when the PIN changes in between', async () => {
    let kid = '';
    const { store } = hookedStore({
      before: async () => {
        const salt = '0'.repeat(32);
        const pin_hmac = await expectedPinHmac(kid, salt, THIRD_PIN);
        await update('members', kid, { pin_salt: salt, pin_hmac });
      },
    });
    const { world, phone, session } = await signedIn({ store });
    kid = world.kid.id;

    expect(await errorOf(await change(phone, PIN, OTHER_PIN))).toMatchObject({
      code: 'pin_incorrect',
    });

    expect((await rowById('sessions', session.id))?.pin_failed_count).toBe(1);
  });
});
