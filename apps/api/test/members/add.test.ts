/** An administrator adds a Member (E01-REQ-63). */
import { meSchema } from '@caromagotchi/contracts/auth';
import { emptySchema } from '@caromagotchi/contracts/clan';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { Browser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid, expectStoredPin } from '../support/entry-and-me';
import { fillFamily, membersOf, sessionsOf } from '../support/families';
import { everyStoredValue, rowById, snapshotExceptRenewal, update } from '../support/inspect';
import { ADMINISTRATORS, actingAs, added, addMember, NEW_MEMBER } from '../support/members';
import { seedMember } from '../support/seed';
import { expectOk, login, pinOtherThan, withPass } from '../support/world';

beforeEach(resetDatabase);

describe('POST /api/families/{id}/members', () => {
  it.each(ADMINISTRATORS)(
    'E01-REQ-63: by the %s, answers 201 with the Member and a temporary PIN, and no cookie',
    async (who) => {
      const { world, phone } = await actingAs(who);

      const response = await addMember(phone, world.familyA.id);

      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
      const { member, temporaryPin } = await added(response);
      expect(member).toEqual({ id: member.id, ...NEW_MEMBER, role: 'member' });
      expect(temporaryPin).toMatch(/^[0-9]{4}$/);
      expect(await sessionsOf(member.id), 'it opens no session').toEqual([]);
    },
  );

  it('E01-REQ-63: stores an active member of that Family, with a PIN marked temporary', async () => {
    const { world, phone } = await actingAs('tutor');
    const version = Number(world.familyA.version);

    const { member } = await added(await addMember(phone, world.familyA.id));

    expect(await rowById('members', member.id)).toMatchObject({
      family_id: world.familyA.id,
      display_name: 'Peque',
      display_name_key: 'peque',
      avatar_id: 'avatar-4',
      role: 'member',
      status: 'active',
      pin_temporary: 1,
      pin_failed_count: 0,
      pin_locked_until: null,
      created_at: TEST_NOW,
    });
    expect((await rowById('families', world.familyA.id))?.version).toBe(version + 1);
  });

  it('E01-REQ-63: the temporary PIN is stored only as the HMAC with its own salt', async () => {
    const { world, phone } = await actingAs('tutor');

    const one = await added(await addMember(phone, world.familyA.id));
    const two = await added(
      await addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName: 'Nico' }),
    );

    const stored = await everyStoredValue();
    const salts = [];
    for (const { member, temporaryPin } of [one, two]) {
      await expectStoredPin(member.id, temporaryPin);
      salts.push(String((await rowById('members', member.id))?.pin_salt));
      expect(stored, 'the PIN is nowhere in the database').not.toContain(temporaryPin);
    }
    expect(salts[0]).toMatch(/^[0-9a-f]{32}$/);
    expect(salts[1]).not.toBe(salts[0]);
  });

  it('E01-REQ-63: the new Member enters with it days later and has to choose a PIN', async () => {
    const { world, phone } = await actingAs('tutor');
    const { member, temporaryPin } = await added(await addMember(phone, world.familyA.id));
    const child = new Browser(phone.app);
    await withPass(child, world.familyA.id, world.codeA.id);
    child.app.clock.advance(30 * 86_400_000);

    const me = await expectOk(await login(child, member.id, temporaryPin), meSchema);

    expect(me).toMatchObject({ id: member.id, mustChoosePin: true, role: 'member' });
    const chosen = pinOtherThan(temporaryPin);
    await expectOk(await child.post('/api/me/pin/choose', { newPin: chosen }), emptySchema);
    expect((await expectOk(await child.get('/api/me'), meSchema)).mustChoosePin).toBe(false);
    await expectStoredPin(member.id, chosen);
  });

  it('E01-REQ-63: stores the name as AD-28 normalises it and answers it so', async () => {
    const { world, phone } = await actingAs('tutor');

    const { member } = await added(
      await addMember(phone, world.familyA.id, {
        displayName: '  Ana   d’Or  ',
        avatarId: 'avatar-4',
      }),
    );

    expect(member.displayName).toBe("Ana d'Or");
    expect((await rowById('members', member.id))?.display_name).toBe("Ana d'Or");
  });

  it.each([
    ['no name', { avatarId: 'avatar-4' }, ['displayName']],
    ['an empty name', { displayName: '   ', avatarId: 'avatar-4' }, ['displayName']],
    ['13 characters', { displayName: 'Abcdefghijklm', avatarId: 'avatar-4' }, ['displayName']],
    ['a sign', { displayName: 'Pe_que', avatarId: 'avatar-4' }, ['displayName']],
    ['no avatar', { displayName: 'Peque' }, ['avatarId']],
    ['an avatar that is none', { displayName: 'Peque', avatarId: 'avatar-9' }, ['avatarId']],
  ])('E01-REQ-63: %s is validation_failed and adds nothing', async (_name, body, fields) => {
    const { world, phone } = await actingAs('tutor');
    const before = await snapshotExceptRenewal();

    await expectInvalid(await addMember(phone, world.familyA.id, body), fields);

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it.each([
    ['a role', { role: 'family_admin' }],
    ['a PIN', { pin: '4071' }],
  ])('E01-REQ-63: a body that also gives %s is validation_failed', async (_name, extra) => {
    const { world, phone } = await actingAs('admin');
    const before = await snapshotExceptRenewal();

    const response = await addMember(phone, world.familyA.id, { ...NEW_MEMBER, ...extra });

    expect(await answerOf(response)).toBe('422 validation_failed');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('places and names', () => {
  it('E01-REQ-63: takes the twelfth place and refuses the thirteenth with family_full', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id, 11);

    expect((await addMember(phone, world.familyA.id)).status).toBe(201);
    const before = await snapshotExceptRenewal();

    await expectCode(
      await addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName: 'Nico' }),
      409,
      'family_full',
    );
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-63: a retired Member takes neither a place nor a name', async () => {
    const { world, phone } = await actingAs('tutor');
    await seedMember(world.familyA.id, { name: 'Peque', retired: true });
    await fillFamily(world.familyA.id, 11);

    expect((await addMember(phone, world.familyA.id)).status).toBe(201);

    expect((await membersOf(world.familyA.id)).filter((m) => m.status === 'active')).toHaveLength(
      12,
    );
  });

  it.each(['Bruno', 'BRUNO', ' bruno '])(
    'E01-REQ-63: «%s», already in the Family, is name_taken',
    async (displayName) => {
      const { world, phone } = await actingAs('tutor');
      const before = await snapshotExceptRenewal();

      await expectCode(
        await addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName }),
        409,
        'name_taken',
      );

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-63: the same name in another Family is free', async () => {
    const { world, phone } = await actingAs('tutor');

    const response = await addMember(phone, world.familyA.id, {
      ...NEW_MEMBER,
      displayName: 'Clara',
    });

    expect(response.status).toBe(201);
  });

  it('E01-REQ-63: a full Family with that name taken answers family_full', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id);

    await expectCode(
      await addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName: 'Bruno' }),
      409,
      'family_full',
    );
  });

  it('E01-REQ-63: sending it again after a lost answer is name_taken, and a reset gives the PIN', async () => {
    const { world, phone } = await actingAs('tutor');
    const { member } = await added(await addMember(phone, world.familyA.id));

    await expectCode(await addMember(phone, world.familyA.id), 409, 'name_taken');

    const reset = await phone.post(`/api/members/${member.id}/reset-pin`, {});
    expect(reset.status).toBe(200);
  });
});

describe('the temporary PIN', () => {
  it('E01-REQ-63: of an addition is never weak', { timeout: 60_000 }, async () => {
    const { world, phone } = await actingAs('admin');
    const pins: string[] = [];

    // With 300 draws, a generator that lets weak PINs through shows one almost surely.
    for (let number = 0; number < 300; number += 1) {
      const { member, temporaryPin } = await added(await addMember(phone, world.familyA.id));
      pins.push(temporaryPin);
      // Leaves the place and the name for the next one.
      await update('members', member.id, { status: 'retired', pin_hmac: null, pin_salt: null });
    }

    expect(pins.filter(isWeakPin)).toEqual([]);
    expect(new Set(pins).size, 'it is drawn at random').toBeGreaterThan(200);
  });
});
