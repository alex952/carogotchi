/** Name and avatar in «Yo»: `POST /api/me/profile` (E01-REQ-49, 50 and 58). */
import { meSchema, profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser, newBrowser, setCookies } from '../support/browser';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import {
  expectCode,
  expectedMe,
  expectInvalid,
  rawMe,
  signedInAs,
  updateProfile,
} from '../support/entry-and-me';
import { expectEvents, seedRoles, signInAs } from '../support/families';
import { rowById, rows, snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { AN_UNKNOWN_ID, expectOk } from '../support/world';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

describe('changing my name or avatar', () => {
  it.each([
    ['the name', { displayName: 'Brunete' }, 'Brunete', 'avatar-1'],
    ['the avatar', { avatarId: 'avatar-5' }, 'Bruno', 'avatar-5'],
    ['both', { displayName: 'Brunete', avatarId: 'avatar-8' }, 'Brunete', 'avatar-8'],
  ])('E01-REQ-58: saves %s and answers the new Me', async (_what, body, displayName, avatarId) => {
    const { world, phone, member } = await signedInAs('kid');

    const me = await rawMe(await updateProfile(phone, body));

    expect(me).toEqual(expectedMe(world, { id: member.id, displayName, avatarId }));
    expect(await rowById('members', member.id)).toMatchObject({
      display_name: displayName,
      display_name_key: displayName.toLowerCase(),
      avatar_id: avatarId,
    });
    expect(await expectOk(await phone.get('/api/me'), meSchema)).toEqual(me);
    const { profiles } = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);
    expect(profiles.find((p) => p.id === member.id)).toEqual({
      id: member.id,
      displayName,
      avatarId,
    });
  });

  it('E01-REQ-58: the profile list is in the order of the new name', async () => {
    const { phone } = await signedInAs('kid');

    await updateProfile(phone, { displayName: 'Aaron' });

    const { profiles } = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);
    expect(profiles.map((p) => p.displayName)).toEqual(['Aaron', 'Alba']);
  });

  it('E01-REQ-58: changes no other Member, leaves the session as it was and writes no cookie or event', async () => {
    const { phone, member, session } = await signedInAs('kid', 'stale');
    const others = (await rows('members')).filter((m) => m.id !== member.id);
    const before = await rowById('sessions', session.id);

    const response = await updateProfile(phone, {
      displayName: 'Brunete',
      avatarId: 'avatar-6',
    });

    expect(response.status).toBe(200);
    expect(setCookies(response)).toEqual([]);
    expect((await rows('members')).filter((m) => m.id !== member.id)).toEqual(others);
    const after = await rowById('sessions', session.id);
    expect(after).toMatchObject({
      token_hash: before?.token_hash,
      pin_verified_at: before?.pin_verified_at,
    });
    await expectEvents();
  });

  it('E01-REQ-58: no name reaches the console, when it is saved or refused', async () => {
    const output = captureConsole();
    const { phone } = await signedInAs('kid');

    expect((await updateProfile(phone, { displayName: 'Zafiro' })).status).toBe(200);
    await expectCode(await updateProfile(phone, { displayName: 'Alba' }), 409, 'name_taken');

    for (const name of ['Zafiro', 'Bruno', 'Alba']) expect(output.text()).not.toContain(name);
  });

  it.each(['kid', 'tutor', 'admin'] as const)(
    'E01-REQ-58: a %s changes their own data without a recent PIN',
    async (who) => {
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world[who], world.codeA.id, 'stale');

      const me = await rawMe(await updateProfile(phone, { avatarId: 'avatar-4' }));

      expect(me.id).toBe(world[who].id);
      expect(me.avatarId).toBe('avatar-4');
    },
  );

  it('E01-REQ-49, E01-REQ-58: stores the name normalised', async () => {
    const { phone } = await signedInAs('kid');

    const me = await rawMe(await updateProfile(phone, { displayName: '  La   D’Ana ' }));

    expect(me.displayName).toBe("La D'Ana");
  });

  it.each([
    ['my own name', 'Bruno'],
    ['my own name in other case', 'BRUNO'],
  ])('E01-REQ-50: writing %s again is not a collision', async (_name, displayName) => {
    const { phone } = await signedInAs('kid');

    const me = await rawMe(await updateProfile(phone, { displayName }));

    expect(me.displayName).toBe(displayName);
  });

  it.each([
    ['the name of another Member of my Family', 'Alba'],
    ['that name in other case and with spaces', '  aLBA '],
  ])('E01-REQ-50: %s answers name_taken and saves nothing, avatar included', async (_n, name) => {
    const { phone } = await signedInAs('kid');
    const before = await snapshotExceptRenewal();

    await expectCode(
      await updateProfile(phone, { displayName: name, avatarId: 'avatar-7' }),
      409,
      'name_taken',
    );

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-50: the names of another Family, of a retired Member and look-alikes are free', async () => {
    const { world, phone } = await signedInAs('kid');
    await seedMember(world.familyA.id, { name: 'Elsa', retired: true });

    for (const displayName of ['Clara', 'Elsa', '\u0410lba']) {
      expect((await updateProfile(phone, { displayName })).status, displayName).toBe(200);
    }
  });

  it('E01-REQ-50: a name taken between the read and the batch answers name_taken', async () => {
    const { world, phone: first, member } = await signedInAs('kid');
    const { store, guardedBatches } = hookedStore({
      before: () =>
        update('members', world.admin.id, { display_name: 'Gala', display_name_key: 'gala' }),
    });
    const phone = newBrowser({ store });
    for (const [name, value] of first.jar) phone.jar.set(name, value);

    await expectCode(await updateProfile(phone, { displayName: 'Gala' }), 409, 'name_taken');

    expect(guardedBatches()).toBeGreaterThan(0);
    expect((await rowById('members', member.id))?.display_name).toBe('Bruno');
  });

  it('E01-REQ-50: two Members who take one name at once: one gets it and one name_taken', async () => {
    const { world, phone } = await signedInAs('kid');
    const other = new Browser(phone.app);
    await signInAs(other, world.admin, world.codeA.id);

    const answers = await Promise.all([
      updateProfile(phone, { displayName: 'Gala' }),
      updateProfile(other, { displayName: 'Gala' }),
    ]);

    expect(answers.map((a) => a.status).sort()).toEqual([200, 409]);
    expect((await rows('members')).filter((m) => m.display_name === 'Gala')).toHaveLength(1);
  });

  it('E01-REQ-58: a name saved while another device saves the avatar does not undo it', async () => {
    const { phone: first, member } = await signedInAs('kid');
    const { store } = hookedStore({
      before: () => updateProfile(first, { avatarId: 'avatar-7' }),
    });
    const phone = newBrowser({ store });
    for (const [name, value] of first.jar) phone.jar.set(name, value);

    const me = await rawMe(await updateProfile(phone, { displayName: 'Gala' }));

    expect(me).toMatchObject({ displayName: 'Gala', avatarId: 'avatar-7' });
    expect(await rowById('members', member.id)).toMatchObject({
      display_name: 'Gala',
      avatar_id: 'avatar-7',
    });
  });

  it('E01-REQ-58: a Member retired while saving changes nothing', async () => {
    const { phone: first, member } = await signedInAs('kid');
    const { store } = hookedStore({
      before: () =>
        update('members', member.id, { status: 'retired', pin_salt: null, pin_hmac: null }),
    });
    const phone = newBrowser({ store });
    for (const [name, value] of first.jar) phone.jar.set(name, value);

    await expectCode(await updateProfile(phone, { displayName: 'Gala' }), 401, 'unauthenticated');

    expect((await rowById('members', member.id))?.display_name).toBe('Bruno');
  });

  it.each([
    ['nothing to change', {}, []],
    ['an empty name', { displayName: ' ' }, ['displayName']],
    ['a name of 13 characters', { displayName: 'Abcdefghijklm' }, ['displayName']],
    ['a name with an emoji', { displayName: 'Ana 🐣' }, ['displayName']],
    ['an unknown avatar', { avatarId: 'avatar-9' }, ['avatarId']],
    ['a role', { avatarId: 'avatar-2', role: 'family_admin' }, ['role']],
    ['the id of somebody else', { avatarId: 'avatar-2', id: AN_UNKNOWN_ID }, ['id']],
  ])('E01-REQ-49, E01-REQ-58: rejects %s with validation_failed', async (_name, body, fields) => {
    const { phone } = await signedInAs('kid');
    const before = await snapshot();

    await expectInvalid(await updateProfile(phone, body), fields);

    expect(await snapshot()).toEqual(before);
  });
});
