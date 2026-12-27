/** An administrator renames a Member (E01-REQ-64). */
import { adminMemberSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf, phoneOf } from '../support/admin';
import { setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid } from '../support/entry-and-me';
import { expectEvents, fillFamily } from '../support/families';
import { rowById, snapshotExceptRenewal } from '../support/inspect';
import { ADMINISTRATORS, actingAs, renameMember } from '../support/members';
import { seedMember } from '../support/seed';
import { expectOk } from '../support/world';

beforeEach(resetDatabase);

describe('POST /api/members/{id}/rename', () => {
  it.each(ADMINISTRATORS)(
    'E01-REQ-64: by the %s, stores the new name and answers the Member',
    async (who) => {
      const { world, phone } = await actingAs(who);

      const response = await renameMember(phone, world.kid.id);

      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
      expect(await expectOk(response, adminMemberSchema)).toEqual({
        id: world.kid.id,
        displayName: 'Lalo',
        avatarId: world.kid.avatar_id,
        role: 'member',
      });
      const row = await rowById('members', world.kid.id);
      expect(row).toMatchObject({ display_name: 'Lalo', display_name_key: 'lalo' });
      expect(Number(row?.version)).toBeGreaterThan(Number(world.kid.version));
      for (const column of ['pin_hmac', 'pin_salt', 'pin_temporary', 'role', 'status'] as const) {
        expect(row?.[column], column).toBe(world.kid[column]);
      }
    },
  );

  it('E01-REQ-64: closes no session of the Member, who then sees the new name', async () => {
    const { world, phone } = await actingAs('tutor');
    const kid = await phoneOf(phone, world.kid, world.codeA.id);

    expect((await renameMember(phone, world.kid.id)).status).toBe(200);

    const me = await kid.phone.get('/api/me');
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ displayName: 'Lalo' });
  });

  it('E01-REQ-64: stores the name as AD-28 normalises it', async () => {
    const { world, phone } = await actingAs('tutor');

    const response = await renameMember(phone, world.kid.id, '  Ana   d’Or ');

    expect((await expectOk(response, adminMemberSchema)).displayName).toBe("Ana d'Or");
    expect((await rowById('members', world.kid.id))?.display_name).toBe("Ana d'Or");
  });

  it.each(['Alba', 'ALBA', 'tutora'])(
    'E01-REQ-64: «%s», of somebody else in the Family, is name_taken',
    async (name) => {
      const { world, phone } = await actingAs('admin');
      const before = await snapshotExceptRenewal();

      await expectCode(await renameMember(phone, world.kid.id, name), 409, 'name_taken');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-64: the name of somebody in another Family, or of a retired one, is free', async () => {
    const { world, phone } = await actingAs('admin');
    await seedMember(world.familyA.id, { name: 'Vera', retired: true });

    expect((await renameMember(phone, world.kid.id, 'Clara')).status).toBe(200);
    expect((await renameMember(phone, world.kid.id, 'Vera')).status).toBe(200);
  });

  it('E01-REQ-64: a full Family renames as usual', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id);

    expect((await renameMember(phone, world.kid.id)).status).toBe(200);
  });

  it.each(['Bruno', 'BRUNO'])(
    'E01-REQ-64, E01-REQ-147: writing «%s», their own name, is no collision and is recorded',
    async (name) => {
      const { world, phone, pass } = await actingAs('tutor');

      const response = await renameMember(phone, world.kid.id, name);

      expect((await expectOk(response, adminMemberSchema)).displayName).toBe(name);
      await expectEvents({
        type: 'member_renamed',
        memberId: world.kid.id,
        familyId: world.familyA.id,
        devicePassId: pass.id,
        at: TEST_NOW,
      });
    },
  );

  it.each([
    ['empty', ''],
    ['13 characters', 'Abcdefghijklm'],
    ['a sign', 'La_lo'],
    ['a number', 7],
    ['nothing', undefined],
  ])('E01-REQ-64: a name that is %s is validation_failed', async (_name, value) => {
    const { world, phone } = await actingAs('tutor');
    const before = await snapshotExceptRenewal();

    await expectInvalid(
      await phone.post(`/api/members/${world.kid.id}/rename`, { displayName: value }),
      ['displayName'],
    );

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-64: a body that also changes the avatar is validation_failed', async () => {
    const { world, phone } = await actingAs('tutor');
    const before = await snapshotExceptRenewal();

    const response = await phone.post(`/api/members/${world.kid.id}/rename`, {
      displayName: 'Lalo',
      avatarId: 'avatar-5',
    });

    expect(await answerOf(response)).toBe('422 validation_failed');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});
