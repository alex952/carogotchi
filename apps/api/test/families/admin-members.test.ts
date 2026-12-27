/** The Members of a Family and their roles (E01-REQ-37 and 53). */
import { meSchema } from '@caromagotchi/contracts/auth';
import { adminMemberSchema, familyMembersResponseSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { asClanAdmin, listMembers, passOf, phoneOf, sameBrowser, setRole } from '../support/admin';
import { setCookies } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid } from '../support/entry-and-me';
import { expectEnvelope } from '../support/envelope';
import { sessionsOf } from '../support/families';
import { rowById, snapshotExceptRenewal, update } from '../support/inspect';
import { resetPin, temporaryPinOf } from '../support/members';
import { seedFamily, seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { expectOk, login, PIN, pinOtherThan } from '../support/world';

beforeEach(resetDatabase);

const members = async (response: Response) =>
  (await expectOk(response, familyMembersResponseSchema)).members;

describe('the Members of a Family', () => {
  it('E01-REQ-53: gives the active ones with id, name, avatar and role, in the order of the name', async () => {
    const { world, admin } = await asClanAdmin();

    const response = await listMembers(admin, world.familyB.id);

    const text = await response.clone().text();
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await members(response)).toEqual([
      {
        id: world.other.id,
        displayName: 'Clara',
        avatarId: world.other.avatar_id,
        role: 'member',
      },
      {
        id: world.otherTutor.id,
        displayName: 'Tutor',
        avatarId: world.otherTutor.avatar_id,
        role: 'family_admin',
      },
    ]);
    expect(text).not.toContain('Retirada');
    expect(text).not.toContain(String(world.other.pin_hmac));
    expect(text).not.toContain(String(world.other.pin_salt));
  });

  it('E01-REQ-53: the family admin reads their own Family, clan admin included', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.tutor, world.codeA.id);

    expect((await members(await listMembers(phone, world.familyA.id))).map((m) => m.role)).toEqual([
      'clan_admin',
      'member',
      'family_admin',
    ]);
  });

  it('E01-REQ-53: a Family without Members gives an empty list', async () => {
    const { world, admin } = await asClanAdmin();
    const family = await seedFamily(world.clan.id, 'Olivo Seis');

    expect(await members(await listMembers(admin, family.id))).toEqual([]);
  });

  it('E01-REQ-15, E01-REQ-93: a family admin gets forbidden for another Family and nothing of it', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.otherTutor, world.codeB.id);

    await expectCode(await listMembers(phone, world.familyA.id), 403, 'forbidden');
  });
});

describe('naming and dismissing a family admin', () => {
  it('E01-REQ-53: names one and answers the Member with the new role', async () => {
    const { world, admin } = await asClanAdmin();
    const version = Number(world.other.version);

    const response = await setRole(admin, world.other.id, 'family_admin');

    expect(setCookies(response)).toEqual([]);
    expect(await expectOk(response, adminMemberSchema)).toEqual({
      id: world.other.id,
      displayName: 'Clara',
      avatarId: world.other.avatar_id,
      role: 'family_admin',
    });
    const row = await rowById('members', world.other.id);
    expect(row).toMatchObject({ role: 'family_admin', version: version + 1 });
    expect(row?.pin_hmac).toBe(world.other.pin_hmac);
  });

  it('E01-REQ-53: dismisses one', async () => {
    const { world, admin } = await asClanAdmin();

    expect((await setRole(admin, world.otherTutor.id, 'member')).status).toBe(200);

    expect((await rowById('members', world.otherTutor.id))?.role).toBe('member');
  });

  it.each([
    ['naming', 'other', 'family_admin'],
    ['dismissing', 'otherTutor', 'member'],
  ] as const)(
    'E01-REQ-37: %s deletes every session of that Member, and of nobody else',
    async (_name, who, role) => {
      const { world, admin, adminSession } = await asClanAdmin();
      const target = world[who];
      const bystander = who === 'other' ? world.otherTutor : world.other;
      const one = await phoneOf(admin, target, world.codeB.id);
      const two = await phoneOf(admin, target, world.codeB.id);
      const other = await phoneOf(admin, bystander, world.codeB.id);

      expect((await setRole(admin, target.id, role)).status).toBe(200);

      expect(await sessionsOf(target.id)).toEqual([]);
      expect(await rowById('sessions', other.session.id)).toBeDefined();
      expect(await rowById('sessions', adminSession.id)).toBeDefined();
      for (const phone of [one.phone, two.phone]) {
        await expectCode(await phone.get('/api/me'), 401, 'unauthenticated');
      }
      expect((await rowById('device_passes', one.pass.id))?.status).toBe('active');
    },
  );

  it('E01-REQ-37, E01-REQ-53: after entering again the new role applies, both ways', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await passOf(admin, world.familyB.id, world.codeB.id);
    const enter = async () =>
      (await expectOk(await login(phone, world.other.id, PIN), meSchema)).role;

    await setRole(admin, world.other.id, 'family_admin');
    expect(await enter()).toBe('family_admin');
    expect((await listMembers(phone, world.familyB.id)).status).toBe(200);

    await setRole(admin, world.other.id, 'member');
    await expectCode(await listMembers(phone, world.familyB.id), 401, 'unauthenticated');
    expect(await enter()).toBe('member');
    await expectCode(await listMembers(phone, world.familyB.id), 403, 'forbidden');
  });

  it.each([
    ['family_admin', 'otherTutor'],
    ['member', 'other'],
  ] as const)(
    'E01-REQ-53: the role %s that the Member already has is state_changed and closes no session',
    async (role, who) => {
      const { world, admin } = await asClanAdmin();
      await phoneOf(admin, world[who], world.codeB.id);
      const before = await snapshotExceptRenewal();

      await expectCode(await setRole(admin, world[who].id, role), 409, 'state_changed');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it.each([['clan_admin'], ['owner'], [''], [undefined], [7]])(
    'E01-REQ-53: the role %s is validation_failed',
    async (role) => {
      const { world, admin } = await asClanAdmin();
      const before = await snapshotExceptRenewal();

      await expectInvalid(await setRole(admin, world.other.id, role), ['role']);

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-53: changes neither the failures nor the wait of the profile', async () => {
    const { world, admin } = await asClanAdmin();
    await update('members', world.other.id, { pin_failed_count: 4, pin_locked_until: null });

    await setRole(admin, world.other.id, 'family_admin');

    expect(await rowById('members', world.other.id)).toMatchObject({
      pin_failed_count: 4,
      pin_locked_until: null,
    });
  });

  it('E01-REQ-53: reaches a Member of the own Family of the clan admin', async () => {
    const { world, admin } = await asClanAdmin();
    const dora = await seedMember(world.familyA.id, { name: 'Dora' });

    expect((await setRole(admin, dora.id, 'family_admin')).status).toBe(200);
    expect((await admin.get('/api/me')).status).toBe(200);
  });
});

describe('naming somebody who has not chosen their PIN', () => {
  /** Whoever handed out the temporary PIN could enter with it as the new family admin. */
  async function expectRefused(response: Response) {
    const { error } = await expectEnvelope(response, 409, 'state_changed');
    expect(error.details).toEqual({ reason: 'pin_temporary' });
  }

  it('E01-REQ-53, E01-REQ-24: is refused, with its reason and without changes', async () => {
    const { world, admin } = await asClanAdmin();
    await update('members', world.other.id, { pin_temporary: 1 });
    const before = await snapshotExceptRenewal();

    await expectRefused(await setRole(admin, world.other.id, 'family_admin'));

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-53: goes ahead once they have entered and chosen one', async () => {
    const { world, admin } = await asClanAdmin();
    const temporaryPin = await temporaryPinOf(await resetPin(admin, world.other.id));
    await expectRefused(await setRole(admin, world.other.id, 'family_admin'));
    const { phone } = await passOf(admin, world.familyB.id, world.codeB.id);
    await login(phone, world.other.id, temporaryPin);
    await phone.post('/api/me/pin/choose', { newPin: pinOtherThan(temporaryPin) });

    expect((await setRole(admin, world.other.id, 'family_admin')).status).toBe(200);
  });

  it('E01-REQ-53: is refused if the PIN is reset between the read and the batch', async () => {
    const { world, admin } = await asClanAdmin();
    const tutor = await phoneOf(admin, world.otherTutor, world.codeB.id);
    const { store } = hookedStore({ before: () => resetPin(tutor.phone, world.other.id) });

    await expectRefused(
      await setRole(sameBrowser(admin, { store }), world.other.id, 'family_admin'),
    );

    expect((await rowById('members', world.other.id))?.role).toBe('member');
  });

  it('E01-REQ-53: dismissing does not ask for a chosen PIN', async () => {
    const { world, admin } = await asClanAdmin();
    await update('members', world.otherTutor.id, { pin_temporary: 1 });

    expect((await setRole(admin, world.otherTutor.id, 'member')).status).toBe(200);
  });
});
