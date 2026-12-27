/** An administrator retires a Member: what one batch changes and what it keeps. */
import {
  adminFamiliesResponseSchema,
  emptySchema,
  familyMembersResponseSchema,
} from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { listFamilies, listMembers, phoneOf } from '../support/admin';
import { Browser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectCode } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { fillFamily, historyOf, membersOf, retirementsOf, sessionsOf } from '../support/families';
import { rowById, rows } from '../support/inspect';
import { ADMINISTRATORS, actingAs, addMember, renameMember, resetPin } from '../support/members';
import { MINUTE, seedEntry } from '../support/pin-session';
import { reactivateMember, retired, retireMember } from '../support/retirement';
import { seedMember, seedRetirement } from '../support/seed';
import { expectOk, login, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

/** A pass without its `version`, which the request of its own browser changes. */
const withoutVersion = (row: object | undefined) => ({ ...row, version: undefined });

const namesAtProfiles = async (phone: Browser) =>
  JSON.stringify(await (await phone.get('/api/profiles')).json());

describe('POST /api/members/{id}/retire', () => {
  it.each(ADMINISTRATORS)(
    'E01-REQ-69: by the %s, answers an empty object, with no session cookie',
    async (who) => {
      const { world, phone } = await actingAs(who);

      const response = await retireMember(phone, world.kid.id);

      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
      await expectOk(response, emptySchema);
    },
  );

  it('E01-REQ-69, E01-REQ-74: opens one period and keeps the row, name, avatar, role and Family', async () => {
    const { world, phone } = await actingAs('tutor');
    phone.app.clock.advance(MINUTE);

    await retired(phone, world.kid.id);

    const row = await rowById('members', world.kid.id);
    expect(row).toMatchObject({
      status: 'retired',
      family_id: world.familyA.id,
      display_name: 'Bruno',
      avatar_id: world.kid.avatar_id,
      role: 'member',
      created_at: world.kid.created_at,
    });
    expect(Number(row?.version)).toBeGreaterThan(Number(world.kid.version));
    expect(await retirementsOf(world.kid.id)).toMatchObject([
      { retired_at: TEST_NOW + MINUTE, reactivated_at: null },
    ]);
  });

  it('E01-REQ-105: erases the PIN in the same batch, with no failures and no wait', async () => {
    const { world, phone } = await actingAs('tutor');
    const blocked = await seedMember(world.familyA.id, {
      name: 'Vera',
      temporaryPin: true,
      failedCount: 7,
      lockedUntil: TEST_NOW + 60 * MINUTE,
    });

    await retired(phone, blocked.id);

    expect(await rowById('members', blocked.id)).toMatchObject({
      status: 'retired',
      pin_hmac: null,
      pin_salt: null,
      pin_temporary: 0,
      pin_failed_count: 0,
      pin_locked_until: null,
    });
  });

  it('E01-REQ-134: deletes every session of that Member, and of nobody else', async () => {
    const { world, phone, session } = await actingAs('tutor');
    await phoneOf(phone, world.kid, world.codeA.id);
    await phoneOf(phone, world.kid, world.codeA.id);
    const bystander = await phoneOf(phone, world.other, world.codeB.id);

    await retired(phone, world.kid.id);

    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await rowById('sessions', bystander.session.id)).toBeDefined();
    expect(await rowById('sessions', session.id)).toBeDefined();
  });

  it('E01-REQ-69: keeps the device passes and the history of who entered with them', async () => {
    const { world, phone } = await actingAs('tutor');
    const kid = await phoneOf(phone, world.kid, world.codeA.id);
    await seedEntry(kid.pass.id, world.kid.id, TEST_NOW);
    await seedEntry(kid.pass.id, world.tutor.id, TEST_NOW);
    const pass = await rowById('device_passes', kid.pass.id);
    const history = await historyOf(kid.pass.id);

    await retired(phone, world.kid.id);

    expect(withoutVersion(await rowById('device_passes', kid.pass.id))).toEqual(
      withoutVersion(pass),
    );
    expect(await historyOf(kid.pass.id)).toEqual(history);
    expect(await rows('device_pass_members')).toHaveLength(2);
  });

  it('E01-REQ-82, E01-REQ-100: the retired Member cannot enter and no session opens', async () => {
    const { world, phone } = await actingAs('tutor');
    const kid = new Browser(phone.app);
    await withPass(kid, world.familyA.id, world.codeA.id);
    await retired(phone, world.kid.id);

    await expectCode(await login(kid, world.kid.id, PIN), 404, 'not_found');

    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('E01-REQ-137, E01-REQ-161: their open device is unauthenticated, without saying it expired', async () => {
    const { world, phone } = await actingAs('tutor');
    const kid = await phoneOf(phone, world.kid, world.codeA.id);
    expect(await namesAtProfiles(kid.phone)).toContain('Bruno');

    await retired(phone, world.kid.id);

    await expectCode(await kid.phone.get('/api/me'), 401, 'unauthenticated');
    // The pass stays, so the device can go back to «Elegir perfil», where they are no longer.
    const profiles = await namesAtProfiles(kid.phone);
    expect(profiles).toContain('Tutora');
    expect(profiles).not.toContain('Bruno');
  });

  it.each(ADMINISTRATORS)('E01-REQ-111: the lists of the %s no longer have them', async (who) => {
    const { world, phone } = await actingAs(who);

    await retired(phone, world.kid.id);

    const { members } = await expectOk(
      await listMembers(phone, world.familyA.id),
      familyMembersResponseSchema,
    );
    expect(members.map((member) => member.id)).not.toContain(world.kid.id);
    expect(members).toHaveLength(2);
  });

  it('E01-REQ-111: the count of their Family goes down', async () => {
    const { world, phone } = await actingAs('admin');

    await retired(phone, world.kid.id);

    const { families } = await expectOk(await listFamilies(phone), adminFamiliesResponseSchema);
    expect(families.find((family) => family.id === world.familyA.id)?.activeMemberCount).toBe(2);
  });

  it.each([
    ['member.rename', renameMember],
    ['member.resetPin', resetPin],
  ] as const)('E01-REQ-110: %s on them is not_found afterwards', async (_name, command) => {
    const { world, phone } = await actingAs('admin');
    await retired(phone, world.kid.id);

    await expectCode(await command(phone, world.kid.id), 404, 'not_found');
  });

  it('E01-REQ-69, E01-REQ-111: frees their place and their name', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id);
    const newcomer = { displayName: 'Bruno', avatarId: 'avatar-4' };
    expect((await addMember(phone, world.familyA.id, newcomer)).status).toBe(409);

    await retired(phone, world.kid.id);

    expect((await addMember(phone, world.familyA.id, newcomer)).status).toBe(201);
    const active = (await membersOf(world.familyA.id)).filter((m) => m.status === 'active');
    expect(active).toHaveLength(12);
  });

  it('E01-REQ-109: a second retirement is state_changed and opens no other period', async () => {
    const { world, phone } = await actingAs('tutor');
    await retired(phone, world.kid.id);
    phone.app.clock.advance(MINUTE);

    await expectCode(await retireMember(phone, world.kid.id), 409, 'state_changed');

    expect(await retirementsOf(world.kid.id)).toMatchObject([{ retired_at: TEST_NOW }]);
  });

  it('E01-REQ-107: the database refuses a second open period', async () => {
    const { world } = await actingAs('tutor');

    await expect(seedRetirement(world.retired.id).then(() => 'stored')).rejects.toThrow(/UNIQUE/);
  });

  it('E01-REQ-74: a retirement after an earlier period adds another one', async () => {
    const { world, phone } = await actingAs('tutor');
    await seedRetirement(world.kid.id, TEST_NOW - 10 * MINUTE, TEST_NOW - 5 * MINUTE);

    await retired(phone, world.kid.id);

    const periods = await retirementsOf(world.kid.id);
    expect(periods.filter((p) => p.reactivated_at === null)).toMatchObject([
      { retired_at: TEST_NOW },
    ]);
    expect(periods).toHaveLength(2);
  });

  it('E01-REQ-74, E01-REQ-71: retired and reactivated twice leaves two closed periods', async () => {
    const { world, phone } = await actingAs('admin');
    for (let round = 0; round < 2; round += 1) {
      await retired(phone, world.kid.id);
      phone.app.clock.advance(MINUTE);
      expect((await reactivateMember(phone, world.kid.id)).status).toBe(200);
      phone.app.clock.advance(MINUTE);
    }

    const periods = (await retirementsOf(world.kid.id)).sort(
      (a, b) => Number(a.retired_at) - Number(b.retired_at),
    );
    expect(periods).toMatchObject([
      { retired_at: TEST_NOW, reactivated_at: TEST_NOW + MINUTE },
      { retired_at: TEST_NOW + 2 * MINUTE, reactivated_at: TEST_NOW + 3 * MINUTE },
    ]);
  });

  it('E01-REQ-69: a body with data is validation_failed and retires nobody', async () => {
    const { world, phone } = await actingAs('tutor');

    const response = await retireMember(phone, world.kid.id, { reason: 'otra' });

    expect(response.status).toBe(422);
    expect((await rowById('members', world.kid.id))?.status).toBe('active');
    const { results } = await testEnv.DB.prepare('SELECT * FROM member_retirements').all();
    expect(results).toHaveLength(1);
  });
});
