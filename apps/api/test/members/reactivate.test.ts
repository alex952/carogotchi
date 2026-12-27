/** The clan admin reactivates a retired Member. */
import { meSchema } from '@caromagotchi/contracts/auth';
import { temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { Browser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid, expectStoredPin } from '../support/entry-and-me';
import { fillFamily, retirementsOf, sessionsOf } from '../support/families';
import { everyStoredValue, rowById, snapshotExceptRenewal } from '../support/inspect';
import { actingAs, temporaryPinOf } from '../support/members';
import { expectIncorrect, lockState, MINUTE } from '../support/pin-session';
import { reactivateMember, retired } from '../support/retirement';
import { seedDevicePass, seedMember, seedSession } from '../support/seed';
import { expectOk, login, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

const asAdmin = async () => {
  const { world, phone, pass } = await actingAs('admin');
  return { world, admin: phone, pass };
};

async function atProfiles(admin: Browser, familyId: string, familyCodeId: string) {
  const phone = new Browser(admin.app);
  await withPass(phone, familyId, familyCodeId);
  return phone;
}

describe('POST /api/members/{id}/reactivate', () => {
  it('E01-REQ-106: answers the temporary PIN alone, with no session cookie', async () => {
    const { world, admin } = await asAdmin();

    const response = await reactivateMember(admin, world.retired.id);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
    const body = await expectOk(response, temporaryPinResponseSchema);
    expect(body.temporaryPin).toMatch(/^[0-9]{4}$/);
  });

  it('E01-REQ-71, E01-REQ-106: active again in the same Family, with a temporary PIN and no failures', async () => {
    const { world, admin } = await asAdmin();
    const before = await rowById('members', world.retired.id);

    const temporaryPin = await temporaryPinOf(await reactivateMember(admin, world.retired.id));

    const row = await rowById('members', world.retired.id);
    expect(row).toMatchObject({
      status: 'active',
      family_id: world.familyB.id,
      role: 'member',
      display_name: 'Retirada',
      avatar_id: before?.avatar_id,
      pin_temporary: 1,
    });
    expect(await lockState(world.retired.id)).toEqual({ count: 0, lockedUntil: null });
    await expectStoredPin(world.retired.id, temporaryPin);
    expect(await everyStoredValue()).not.toContain(temporaryPin);
  });

  it('E01-REQ-106: clears the failures and the wait that a retired row still has', async () => {
    const { world, admin } = await asAdmin();
    const waiting = await seedMember(world.familyB.id, {
      name: 'Vera',
      retired: true,
      failedCount: 7,
      lockedUntil: TEST_NOW + 60 * MINUTE,
    });

    expect((await reactivateMember(admin, waiting.id)).status).toBe(200);

    expect(await lockState(waiting.id)).toEqual({ count: 0, lockedUntil: null });
  });

  it('E01-REQ-71: a former family admin is family admin again', async () => {
    const { world, admin } = await asAdmin();
    await retired(admin, world.otherTutor.id);

    const temporaryPin = await temporaryPinOf(await reactivateMember(admin, world.otherTutor.id));

    const phone = await atProfiles(admin, world.familyB.id, world.codeB.id);
    const me = await expectOk(await login(phone, world.otherTutor.id, temporaryPin), meSchema);
    expect(me).toMatchObject({ role: 'family_admin', mustChoosePin: true });
  });

  it('E01-REQ-106: enters with the temporary PIN and not with the one of before', async () => {
    const { world, admin } = await asAdmin();
    await retired(admin, world.kid.id);
    const temporaryPin = await temporaryPinOf(await reactivateMember(admin, world.kid.id));
    const phone = await atProfiles(admin, world.familyA.id, world.codeA.id);

    // A random temporary PIN may be the old one.
    if (temporaryPin !== PIN) await expectIncorrect(await login(phone, world.kid.id, PIN));

    const me = await expectOk(await login(phone, world.kid.id, temporaryPin), meSchema);
    expect(me.mustChoosePin).toBe(true);
  });

  it('E01-REQ-106: the temporary PIN is never weak', { timeout: 60_000 }, async () => {
    const { world, admin } = await asAdmin();
    const pins: string[] = [];

    for (let number = 0; number < 100; number += 1) {
      pins.push(await temporaryPinOf(await reactivateMember(admin, world.retired.id)));
      await retired(admin, world.retired.id);
    }

    expect(pins.filter(isWeakPin)).toEqual([]);
    expect(new Set(pins).size).toBeGreaterThan(80);
  });

  it('E01-REQ-71, E01-REQ-74: closes the period at that instant', async () => {
    const { world, admin } = await asAdmin();
    admin.app.clock.advance(MINUTE);

    expect((await reactivateMember(admin, world.retired.id)).status).toBe(200);

    expect(await retirementsOf(world.retired.id)).toMatchObject([
      { retired_at: TEST_NOW, reactivated_at: TEST_NOW + MINUTE },
    ]);
  });

  it('E01-REQ-74: a clock behind the retirement closes the period at the retirement', async () => {
    const { world, admin } = await asAdmin();
    const ahead = await seedMember(world.familyB.id, {
      name: 'Vera',
      retired: true,
      retiredAt: TEST_NOW + MINUTE,
    });

    expect((await reactivateMember(admin, ahead.id)).status).toBe(200);

    expect(await retirementsOf(ahead.id)).toMatchObject([
      { retired_at: TEST_NOW + MINUTE, reactivated_at: TEST_NOW + MINUTE },
    ]);
  });

  it('E01-REQ-134: deletes any session of that Member, and of nobody else', async () => {
    const { world, admin, pass } = await asAdmin();
    const stray = await seedDevicePass(world.familyB.id, world.codeB.id);
    await seedSession(world.retired.id, stray.id);
    const bystander = await seedSession(world.other.id, pass.id);

    expect((await reactivateMember(admin, world.retired.id)).status).toBe(200);

    expect(await sessionsOf(world.retired.id)).toEqual([]);
    expect(await rowById('sessions', bystander.id)).toBeDefined();
  });

  it('E01-REQ-135: anchored in the Family, whose version moves on', async () => {
    const { world, admin } = await asAdmin();

    expect((await reactivateMember(admin, world.retired.id)).status).toBe(200);

    const family = await rowById('families', world.familyB.id);
    expect(Number(family?.version)).toBeGreaterThan(Number(world.familyB.version));
  });

  it('E01-REQ-109: an active Member, or the same one twice, is state_changed', async () => {
    const { world, admin } = await asAdmin();
    const temporaryPin = await temporaryPinOf(await reactivateMember(admin, world.retired.id));

    await expectCode(await reactivateMember(admin, world.retired.id), 409, 'state_changed');
    await expectCode(await reactivateMember(admin, world.other.id), 409, 'state_changed');

    await expectStoredPin(world.retired.id, temporaryPin);
    await expectStoredPin(world.other.id, PIN);
  });

  it('E01-REQ-73: with 12 active Members it is family_full and saves nothing', async () => {
    const { world, admin } = await asAdmin();
    await fillFamily(world.familyB.id);
    const before = await snapshotExceptRenewal();

    await expectCode(await reactivateMember(admin, world.retired.id), 409, 'family_full');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-73: with 11 there is room', async () => {
    const { world, admin } = await asAdmin();
    await fillFamily(world.familyB.id, 11);

    expect((await reactivateMember(admin, world.retired.id)).status).toBe(200);
  });
});

describe('a name that was taken meanwhile', () => {
  async function taken() {
    const context = await asAdmin();
    await seedMember(context.world.familyB.id, { name: 'Retirada' });
    return context;
  }

  it('E01-REQ-108: is name_taken and saves nothing', async () => {
    const { world, admin } = await taken();
    const before = await snapshotExceptRenewal();

    await expectCode(await reactivateMember(admin, world.retired.id), 409, 'name_taken');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-108: another name reactivates them with it, as normalised', async () => {
    const { world, admin } = await taken();

    const response = await reactivateMember(admin, world.retired.id, { displayName: ' Lalo ' });

    expect(response.status).toBe(200);
    expect(await rowById('members', world.retired.id)).toMatchObject({
      status: 'active',
      display_name: 'Lalo',
      display_name_key: 'lalo',
    });
  });

  it('E01-REQ-108: another name that is taken too is name_taken', async () => {
    const { world, admin } = await taken();
    const before = await snapshotExceptRenewal();

    const response = await reactivateMember(admin, world.retired.id, { displayName: 'CLARA' });

    await expectCode(response, 409, 'name_taken');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-108: the same name in another Family is not taken', async () => {
    const { world, admin } = await asAdmin();
    await seedMember(world.familyA.id, { name: 'Retirada' });

    expect((await reactivateMember(admin, world.retired.id)).status).toBe(200);
  });

  it('E01-REQ-108: their own name in other case, sent as another name, is not a collision', async () => {
    const { world, admin } = await asAdmin();

    const response = await reactivateMember(admin, world.retired.id, { displayName: 'RETIRADA' });

    expect(response.status).toBe(200);
    expect((await rowById('members', world.retired.id))?.display_name).toBe('RETIRADA');
  });

  it('E01-REQ-108: a name that is not valid is validation_failed', async () => {
    const { world, admin } = await asAdmin();

    await expectInvalid(await reactivateMember(admin, world.retired.id, { displayName: 'La_lo' }), [
      'displayName',
    ]);

    expect((await rowById('members', world.retired.id))?.status).toBe('retired');
  });
});

describe('the order of the conflicts', () => {
  it('E01-REQ-109, E01-REQ-73: state_changed comes before family_full and name_taken', async () => {
    const { world, admin } = await asAdmin();
    await fillFamily(world.familyB.id);

    const response = await reactivateMember(admin, world.other.id, { displayName: 'Tutor' });

    expect(await answerOf(response)).toBe('409 state_changed');
  });

  it('E01-REQ-73, E01-REQ-108: family_full comes before name_taken', async () => {
    const { world, admin } = await asAdmin();
    await seedMember(world.familyB.id, { name: 'Retirada' });
    await fillFamily(world.familyB.id);

    expect(await answerOf(await reactivateMember(admin, world.retired.id))).toBe('409 family_full');
  });
});
