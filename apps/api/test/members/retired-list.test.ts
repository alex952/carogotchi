/** The list of retired Members: who is in it, in which order and what each item says. */
import { beforeEach, describe, expect, it } from 'vitest';
import { annulCode, issueCode } from '../support/admin';
import type { Browser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { actingAs } from '../support/members';
import { MINUTE } from '../support/pin-session';
import { listRetired, reactivateMember, retired, retiredOf } from '../support/retirement';
import { seedMember, seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const itemOf = async (admin: Browser, id: string) =>
  (await retiredOf(admin)).find((member) => member.id === id);

const annul = async (admin: Browser, familyId: string) =>
  expect((await annulCode(admin, familyId)).status).toBe(200);
const issue = async (admin: Browser, familyId: string) =>
  expect((await issueCode(admin, familyId)).status).toBe(200);
const later = (admin: Browser) => admin.app.clock.advance(MINUTE);

/** The clan admin, and `other` of the second Family, whose code is active. */
async function atSecondFamily() {
  const { world, phone } = await actingAs('admin');
  return { world, admin: phone, familyId: world.familyB.id, id: world.other.id };
}

describe('GET /api/members/retired', () => {
  it('E01-REQ-113: answers each retired Member with these fields and no other', async () => {
    const { world, phone } = await actingAs('admin');

    const response = await listRetired(phone);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      members: [
        {
          id: world.retired.id,
          displayName: 'Retirada',
          avatarId: world.retired.avatar_id,
          role: 'member',
          family: { id: world.familyB.id, name: world.familyB.name },
          retiredAt: TEST_NOW,
          codeAnnulledSince: false,
        },
      ],
    });
  });

  it('E01-REQ-113: says the role that a former family admin gets back', async () => {
    const { world, phone } = await actingAs('admin');
    await retired(phone, world.otherTutor.id);

    expect(await itemOf(phone, world.otherTutor.id)).toMatchObject({ role: 'family_admin' });
  });

  it('E01-REQ-113: has every Family, newest first', async () => {
    const { world, phone } = await actingAs('admin');
    const old = await seedMember(world.familyA.id, {
      name: 'Vera',
      retired: true,
      retiredAt: TEST_NOW - 10 * MINUTE,
    });
    phone.app.clock.advance(MINUTE);
    await retired(phone, world.kid.id);

    expect((await retiredOf(phone)).map((member) => member.id)).toEqual([
      world.kid.id,
      world.retired.id,
      old.id,
    ]);
  });

  it('E01-REQ-113: has 100 at most, the newest ones', async () => {
    const { world, phone } = await actingAs('admin');
    const seeded: string[] = [];
    for (let number = 1; number <= 101; number += 1) {
      const member = await seedMember(world.familyA.id, {
        name: `Baja ${number}`,
        retired: true,
        retiredAt: TEST_NOW - (102 - number) * MINUTE,
      });
      seeded.push(member.id);
    }

    const ids = (await retiredOf(phone)).map((member) => member.id);

    // The one of `seedRoles` is the newest of all.
    expect(ids).toEqual([world.retired.id, ...seeded.reverse().slice(0, 99)]);
  });

  it('E01-REQ-113: is empty when nobody is retired, also after a reactivation', async () => {
    const { world, phone } = await actingAs('admin');
    expect((await reactivateMember(phone, world.retired.id)).status).toBe(200);

    expect(await retiredOf(phone)).toEqual([]);
  });

  it('E01-REQ-113: the date is that of the open period, not of an earlier one', async () => {
    const { world, admin, familyId, id } = await atSecondFamily();
    await seedRetirement(id, TEST_NOW - 10 * MINUTE, TEST_NOW - 5 * MINUTE);
    await retired(admin, id);

    const items = (await retiredOf(admin)).filter((member) => member.id === id);

    expect(items).toMatchObject([{ retiredAt: TEST_NOW, family: { id: familyId } }]);
    expect(world.other.id).toBe(id);
  });
});

describe('codeAnnulledSince', () => {
  it('E01-REQ-113: false while the code of the retirement is still active', async () => {
    const { admin, id } = await atSecondFamily();
    await retired(admin, id);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: false });
  });

  it('E01-REQ-113: false when the code is only replaced («Emitir otro»)', async () => {
    const { admin, familyId, id } = await atSecondFamily();
    await retired(admin, id);
    later(admin);
    await issue(admin, familyId);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: false });
  });

  it.each([
    ['after it', MINUTE],
    ['at the same instant', 0],
  ])(
    'E01-REQ-113: true when the code is annulled %s, also after a new one',
    async (_when, wait) => {
      const { admin, familyId, id } = await atSecondFamily();
      await retired(admin, id);
      admin.app.clock.advance(wait);
      await annul(admin, familyId);
      expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: true });

      later(admin);
      await issue(admin, familyId);

      expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: true });
    },
  );

  it('E01-REQ-113: true when there was no active code, also once a first one is issued', async () => {
    const { admin, familyId, id } = await atSecondFamily();
    await annul(admin, familyId);
    later(admin);
    await retired(admin, id);
    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: true });

    later(admin);
    await issue(admin, familyId);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: true });
  });

  it('E01-REQ-113: false when the annulled code is older than the retirement and another was active', async () => {
    const { admin, familyId, id } = await atSecondFamily();
    await annul(admin, familyId);
    later(admin);
    await issue(admin, familyId);
    later(admin);
    await retired(admin, id);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: false });
  });

  it('E01-REQ-113: is judged from the open period, not from an earlier one', async () => {
    const { admin, familyId, id } = await atSecondFamily();
    await retired(admin, id);
    later(admin);
    await annul(admin, familyId);
    await issue(admin, familyId);
    expect((await reactivateMember(admin, id)).status).toBe(200);
    later(admin);
    await retired(admin, id);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: false });
  });

  it('E01-REQ-113: annulling the code of another Family does not count', async () => {
    const { world, admin, id } = await atSecondFamily();
    await retired(admin, id);
    later(admin);
    await annul(admin, world.familyA.id);

    expect(await itemOf(admin, id)).toMatchObject({ codeAnnulledSince: false });
  });
});
