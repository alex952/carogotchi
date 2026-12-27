/** An administrator resets the PIN of a Member (E01-REQ-29, 65 and 134). */
import { meSchema } from '@caromagotchi/contracts/auth';
import { temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf, phoneOf } from '../support/admin';
import { Browser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectCode, expectStoredPin } from '../support/entry-and-me';
import { sessionsOf } from '../support/families';
import { everyStoredValue, rowById, snapshotExceptRenewal, update } from '../support/inspect';
import { ADMINISTRATORS, actingAs, resetPin, temporaryPinOf } from '../support/members';
import { expectBlocked, expectIncorrect, lockState, MINUTE } from '../support/pin-session';
import { expectOk, login, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

/** A phone with a pass of the first Family, on the same app. */
async function atProfiles(admin: Browser, familyId: string, familyCodeId: string) {
  const phone = new Browser(admin.app);
  const pass = await withPass(phone, familyId, familyCodeId);
  return { phone, pass };
}

describe('POST /api/members/{id}/reset-pin', () => {
  it.each(ADMINISTRATORS)(
    'E01-REQ-65: by the %s, answers the temporary PIN alone, with no cookie',
    async (who) => {
      const { world, phone } = await actingAs(who);

      const response = await resetPin(phone, world.kid.id);

      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
      const body = await expectOk(response, temporaryPinResponseSchema);
      expect(body.temporaryPin).toMatch(/^[0-9]{4}$/);
    },
  );

  it('E01-REQ-65: stores it as an HMAC with a new salt, marked temporary', async () => {
    const { world, phone } = await actingAs('tutor');

    const temporaryPin = await temporaryPinOf(await resetPin(phone, world.kid.id));

    const row = await rowById('members', world.kid.id);
    await expectStoredPin(world.kid.id, temporaryPin);
    expect(row?.pin_salt).not.toBe(world.kid.pin_salt);
    expect(row?.pin_hmac).not.toBe(world.kid.pin_hmac);
    expect(row).toMatchObject({ pin_temporary: 1, status: 'active', role: 'member' });
    expect(Number(row?.version)).toBeGreaterThan(Number(world.kid.version));
    expect(await everyStoredValue()).not.toContain(temporaryPin);
  });

  it.each([
    ['blocked', 10, null],
    ['waiting', 5, TEST_NOW + 15 * MINUTE],
    ['with three failures', 3, null],
  ])(
    'E01-REQ-29, E01-REQ-65: a profile %s enters again with the temporary PIN',
    async (_name, count, lockedUntil) => {
      const { world, phone } = await actingAs('tutor');
      await update('members', world.kid.id, {
        pin_failed_count: count,
        pin_locked_until: lockedUntil,
      });
      const kid = await atProfiles(phone, world.familyA.id, world.codeA.id);
      if (count === 10) await expectBlocked(await login(kid.phone, world.kid.id, PIN), 'family');

      const temporaryPin = await temporaryPinOf(await resetPin(phone, world.kid.id));

      expect(await lockState(world.kid.id)).toEqual({ count: 0, lockedUntil: null });
      const me = await expectOk(await login(kid.phone, world.kid.id, temporaryPin), meSchema);
      expect(me.mustChoosePin).toBe(true);
    },
  );

  it('E01-REQ-29, E01-REQ-67: the clan admin unblocks a family admin', async () => {
    const { world, phone } = await actingAs('admin');
    await update('members', world.otherTutor.id, { pin_failed_count: 10 });

    const temporaryPin = await temporaryPinOf(await resetPin(phone, world.otherTutor.id));

    const tutor = await atProfiles(phone, world.familyB.id, world.codeB.id);
    expect((await login(tutor.phone, world.otherTutor.id, temporaryPin)).status).toBe(200);
    expect((await rowById('members', world.otherTutor.id))?.role).toBe('family_admin');
  });

  it('E01-REQ-65: the old PIN no longer enters', async () => {
    const { world, phone } = await actingAs('tutor');
    const temporaryPin = await temporaryPinOf(await resetPin(phone, world.kid.id));
    // A random temporary PIN may be the old one.
    if (temporaryPin === PIN) return;
    const kid = await atProfiles(phone, world.familyA.id, world.codeA.id);

    await expectIncorrect(await login(kid.phone, world.kid.id, PIN));
  });

  it('E01-REQ-134: deletes every session of that Member, and of nobody else', async () => {
    const { world, phone, session } = await actingAs('tutor');
    const one = await phoneOf(phone, world.kid, world.codeA.id);
    const two = await phoneOf(phone, world.kid, world.codeA.id);
    const bystander = await phoneOf(phone, world.other, world.codeB.id);

    expect((await resetPin(phone, world.kid.id)).status).toBe(200);

    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await rowById('sessions', bystander.session.id)).toBeDefined();
    expect(await rowById('sessions', session.id)).toBeDefined();
    for (const device of [one, two]) {
      expect((await rowById('device_passes', device.pass.id))?.status).toBe('active');
    }
  });

  it('E01-REQ-134, E01-REQ-161: an open device is unauthenticated, without saying it expired', async () => {
    const { world, phone } = await actingAs('tutor');
    const kid = await phoneOf(phone, world.kid, world.codeA.id);

    await resetPin(phone, world.kid.id);

    await expectCode(await kid.phone.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-65: each call gives a PIN that replaces the one before', async () => {
    const { world, phone } = await actingAs('tutor');
    await resetPin(phone, world.kid.id);
    const salt = (await rowById('members', world.kid.id))?.pin_salt;

    const last = await temporaryPinOf(await resetPin(phone, world.kid.id));

    expect((await rowById('members', world.kid.id))?.pin_salt).not.toBe(salt);
    await expectStoredPin(world.kid.id, last);
  });

  it('E01-REQ-65: the temporary PIN does not expire with time', async () => {
    const { world, phone } = await actingAs('tutor');
    const temporaryPin = await temporaryPinOf(await resetPin(phone, world.kid.id));
    const kid = await atProfiles(phone, world.familyA.id, world.codeA.id);
    kid.phone.app.clock.advance(100 * 86_400_000);

    expect((await login(kid.phone, world.kid.id, temporaryPin)).status).toBe(200);
  });

  it('E01-REQ-65: a temporary PIN is never weak', { timeout: 60_000 }, async () => {
    const { world, phone } = await actingAs('tutor');
    const pins: string[] = [];

    // With 300 draws, a generator that lets weak PINs through shows one almost surely.
    for (let number = 0; number < 300; number += 1) {
      pins.push(await temporaryPinOf(await resetPin(phone, world.kid.id)));
    }

    expect(pins.filter(isWeakPin)).toEqual([]);
    expect(new Set(pins).size).toBeGreaterThan(200);
  });

  it('E01-REQ-65: a body with a chosen PIN is validation_failed', async () => {
    const { world, phone } = await actingAs('tutor');
    const before = await snapshotExceptRenewal();

    const response = await resetPin(phone, world.kid.id, { pin: '6284' });

    expect(await answerOf(response)).toBe('422 validation_failed');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});
