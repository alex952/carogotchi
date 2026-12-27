/**
 * The rows of «Carreras» of the design that reach slice B of story 1.3 and the guard of who acts
 * (E01-REQ-112, 135 and 136). `hookedStore` runs the other command between the read and the batch.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf, phoneOf, setRole } from '../support/admin';
import { Browser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { changePin, createProfile, expectCode, expectStoredPin } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { fillFamily, membersOf, retirementsOf, sessionsOf, signInAs } from '../support/families';
import { rowById, snapshot, update } from '../support/inspect';
import { ADMINISTRATORS, actingAs, addMember, onStore, savingProfile } from '../support/members';
import { securityEvents } from '../support/pin-session';
import { reactivatedPin, reactivateMember, retired, retireMember } from '../support/retirement';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { login, PIN, THIRD_PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

const types = async () => (await securityEvents()).map((event) => event.type);
const activeOf = async (familyId: string) =>
  (await membersOf(familyId)).filter((m) => m.status === 'active');
const answers = async (both: Response[]) => (await Promise.all(both.map(answerOf))).sort();
const openPeriods = async (memberId: string) =>
  (await retirementsOf(memberId)).filter((period) => period.reactivated_at === null);

/** The family admin and a phone of the first Family with a pass, on the same app. */
async function atEntry() {
  const { world, phone } = await actingAs('tutor');
  const kid = new Browser(phone.app);
  await withPass(kid, world.familyA.id, world.codeA.id);
  return { world, admin: phone, kid };
}

/** A second phone of the clan admin, on the same app. */
async function twoPhonesOfTheClanAdmin() {
  const { world, phone } = await actingAs('admin');
  const second = new Browser(phone.app);
  await signInAs(second, world.admin, world.codeA.id);
  return { world, one: phone, two: second };
}

describe('a retirement against the Member', () => {
  it('E01-REQ-136: after the Member entered and before the batch, deletes that session', async () => {
    const { world, admin, kid } = await atEntry();
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        expect((await login(kid, world.kid.id, PIN)).status).toBe(200);
      },
    });

    await retired(onStore(admin, { store }), world.kid.id);

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    await expectCode(await kid.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-136, E01-REQ-82: committed while the Member enters, gives not_found and no session', async () => {
    const { world, admin, kid } = await atEntry();
    const { store, guardedBatches } = hookedStore({
      before: () => retired(admin, world.kid.id),
    });

    await expectCode(await login(onStore(kid, { store }), world.kid.id, PIN), 404, 'not_found');

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('E01-REQ-136, E01-REQ-134: at the same time as the entry, leaves no session', async () => {
    const { world, admin, kid } = await atEntry();

    const [entry, retirement] = await Promise.all([
      login(kid, world.kid.id, PIN),
      retireMember(admin, world.kid.id),
    ]);

    expect(retirement.status).toBe(200);
    expect(['200', '404 not_found']).toContain(await answerOf(entry));
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('E01-REQ-105: committed while the Member changes their PIN, leaves them without one', async () => {
    const { world, admin } = await atEntry();
    const own = await phoneOf(admin, world.kid, world.codeA.id);
    const { store, guardedBatches } = hookedStore({
      before: () => retired(admin, world.kid.id),
    });

    await expectCode(
      await changePin(onStore(own.phone, { store }), PIN, THIRD_PIN),
      401,
      'unauthenticated',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await rowById('members', world.kid.id)).toMatchObject({
      status: 'retired',
      pin_hmac: null,
    });
  });
});

describe('two at once', () => {
  it('E01-REQ-109, E01-REQ-107: two administrators retiring one Member give one 200 and one state_changed', async () => {
    const { world, admin } = await atEntry();
    const clanAdmin = new Browser(admin.app);
    await signInAs(clanAdmin, world.admin, world.codeA.id);

    const both = await Promise.all([
      retireMember(admin, world.kid.id),
      retireMember(clanAdmin, world.kid.id),
    ]);

    expect(await answers(both)).toEqual(['200', '409 state_changed']);
    expect(await openPeriods(world.kid.id)).toHaveLength(1);
    expect(await types()).toEqual(['member_retired']);
  });

  it('E01-REQ-109: a retirement committed between the read and the batch gives state_changed', async () => {
    const { world, one, two } = await twoPhonesOfTheClanAdmin();
    const { store, guardedBatches } = hookedStore({ before: () => retired(two, world.kid.id) });

    await expectCode(
      await retireMember(onStore(one, { store }), world.kid.id),
      409,
      'state_changed',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await retirementsOf(world.kid.id)).toHaveLength(1);
    expect(await types()).toEqual(['member_retired']);
  });

  it('E01-REQ-109: two reactivations of one Member give one PIN and one state_changed', async () => {
    const { world, one, two } = await twoPhonesOfTheClanAdmin();

    const both = await Promise.all([
      reactivateMember(one, world.retired.id),
      reactivateMember(two, world.retired.id),
    ]);

    expect(await answers(both)).toEqual(['200', '409 state_changed']);
    const winner = both.find((response) => response.status === 200) as Response;
    await expectStoredPin(world.retired.id, await reactivatedPin(winner));
    expect(await types()).toEqual(['member_reactivated']);
  });

  it('E01-REQ-109: a reactivation committed between the read and the batch gives state_changed', async () => {
    const { world, one, two } = await twoPhonesOfTheClanAdmin();
    let temporaryPin = '';
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        temporaryPin = await reactivatedPin(await reactivateMember(two, world.retired.id));
      },
    });

    await expectCode(
      await reactivateMember(onStore(one, { store }), world.retired.id),
      409,
      'state_changed',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    await expectStoredPin(world.retired.id, temporaryPin);
    expect(await types()).toEqual(['member_reactivated']);
  });

  it('E01-REQ-136, E01-REQ-135: two reactivations for the last place give one 200 and one family_full', async () => {
    const { world, one } = await twoPhonesOfTheClanAdmin();
    const vera = await seedMember(world.familyB.id, { name: 'Vera', retired: true });
    await fillFamily(world.familyB.id, 11);

    const both = await Promise.all([
      reactivateMember(one, world.retired.id),
      reactivateMember(one, vera.id),
    ]);

    expect(await answers(both)).toEqual(['200', '409 family_full']);
    expect(await activeOf(world.familyB.id)).toHaveLength(12);
    expect(await types()).toEqual(['member_reactivated']);
  });

  it('E01-REQ-135: a reactivation and an addition for the last place give one family_full', async () => {
    const { world, one } = await twoPhonesOfTheClanAdmin();
    await fillFamily(world.familyB.id, 11);

    const both = await Promise.all([
      reactivateMember(one, world.retired.id),
      addMember(one, world.familyB.id),
    ]);

    const got = await answers(both);
    expect(got.filter((answer) => answer === '409 family_full')).toHaveLength(1);
    expect(got.filter((answer) => answer.startsWith('20'))).toHaveLength(1);
    expect(await activeOf(world.familyB.id)).toHaveLength(12);
  });

  it('E01-REQ-135, E01-REQ-108: a reactivation and a new profile with the name give one name_taken', async () => {
    const { world, one } = await twoPhonesOfTheClanAdmin();
    const stranger = new Browser(one.app);
    await withPass(stranger, world.familyB.id, world.codeB.id);

    const both = await Promise.all([
      reactivateMember(one, world.retired.id),
      createProfile(stranger, { displayName: 'Retirada', avatarId: 'avatar-3', pin: '8305' }),
    ]);

    const got = await answers(both);
    expect(got.filter((answer) => answer === '409 name_taken')).toHaveLength(1);
    expect(got.filter((answer) => answer.startsWith('20'))).toHaveLength(1);
    const named = (await activeOf(world.familyB.id)).filter((m) => m.display_name === 'Retirada');
    expect(named).toHaveLength(1);
  });
});

describe('taken between the read and the batch of a reactivation', () => {
  it.each([
    ['family_full', 'the last place', 11, 'Vera'],
    ['name_taken', 'the name', 3, 'Retirada'],
  ])('E01-REQ-135: %s when %s goes, without changes', async (code, _what, total, name) => {
    const { world, one } = await twoPhonesOfTheClanAdmin();
    await fillFamily(world.familyB.id, total);
    const { store, guardedBatches } = hookedStore({
      before: () => seedMember(world.familyB.id, { name }),
    });

    await expectCode(await reactivateMember(onStore(one, { store }), world.retired.id), 409, code);

    expect(guardedBatches()).toBeGreaterThan(0);
    expect((await rowById('members', world.retired.id))?.status).toBe('retired');
    expect(await openPeriods(world.retired.id)).toHaveLength(1);
    expect(await types()).toEqual([]);
  });
});

describe('the target changes under a retirement', () => {
  it('E01-REQ-66: a family admin is forbidden once the Member is named family admin', async () => {
    const { world, admin } = await atEntry();
    const clanAdmin = new Browser(admin.app);
    await signInAs(clanAdmin, world.admin, world.codeA.id);
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        expect((await setRole(clanAdmin, world.kid.id, 'family_admin')).status).toBe(200);
      },
    });

    await expectCode(await retireMember(onStore(admin, { store }), world.kid.id), 403, 'forbidden');

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await rowById('members', world.kid.id)).toMatchObject({
      status: 'active',
      pin_hmac: world.kid.pin_hmac,
    });
    expect(await retirementsOf(world.kid.id)).toEqual([]);
    expect(await types()).toEqual(['member_role_changed']);
  });
});

const ABOUT = [
  ['member.retire', (phone: Browser, kid: string, _gone: string) => retireMember(phone, kid)],
  [
    'member.reactivate',
    (phone: Browser, _kid: string, gone: string) => reactivateMember(phone, gone),
  ],
] as const;

const CHANGES = [
  ['is retired', { status: 'retired', pin_hmac: null, pin_salt: null }],
  ['loses the role', { role: 'member' }],
] as const;

/** Who may send each one. */
const SENT = [
  ['tutor', 'member.retire', ABOUT[0][1]],
  ['admin', 'member.retire', ABOUT[0][1]],
  ['admin', 'member.reactivate', ABOUT[1][1]],
] as const;

describe.each(CHANGES)('when whoever acts %s meanwhile (E01-REQ-112)', (_how, change) => {
  it.each(SENT)(
    'E01-REQ-112: for the %s, %s is unauthenticated and nothing changes',
    async (who, _name, command) => {
      const { world, phone, actor } = await actingAs(who);
      let after: Awaited<ReturnType<typeof snapshot>> | undefined;
      const { store, guardedBatches } = hookedStore({
        before: async () => {
          await update('members', actor.id, change);
          await testEnv.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(actor.id).run();
          after = await snapshot();
        },
      });

      await expectCode(
        await command(onStore(phone, { store }), world.kid.id, world.retired.id),
        401,
        'unauthenticated',
      );

      expect(guardedBatches(), 'the command commits with guards').toBeGreaterThan(0);
      expect(await snapshot()).toEqual(after);
    },
  );
});

describe('a family admin who is retired while their command is in flight', () => {
  it('E01-REQ-112: a real retirement leaves that command without effect', async () => {
    const { world, admin } = await atEntry();
    const clanAdmin = new Browser(admin.app);
    await signInAs(clanAdmin, world.admin, world.codeA.id);
    const { store } = hookedStore({ before: () => retired(clanAdmin, world.tutor.id) });

    await expectCode(
      await retireMember(onStore(admin, { store }), world.kid.id),
      401,
      'unauthenticated',
    );

    expect((await rowById('members', world.kid.id))?.status).toBe('active');
    expect(await retirementsOf(world.kid.id)).toEqual([]);
    expect(await types()).toEqual(['member_retired']);
  });
});

describe('one after the other at one instant', () => {
  it.each(ADMINISTRATORS)(
    'E01-REQ-74: retired by the %s and reactivated at once leaves one closed period',
    async (who) => {
      const { world, phone } = await actingAs(who);
      const clanAdmin = new Browser(phone.app);
      await signInAs(clanAdmin, world.admin, world.codeA.id);

      await retired(phone, world.kid.id);
      expect((await reactivateMember(clanAdmin, world.kid.id)).status).toBe(200);

      expect(await retirementsOf(world.kid.id)).toMatchObject([
        { retired_at: TEST_NOW, reactivated_at: TEST_NOW },
      ]);
    },
  );
});

describe('a Member who keeps changing', () => {
  it('E01-REQ-71: a reactivation gives up with conflict after three attempts, without changes', async () => {
    const { world, phone } = await actingAs('admin');
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        const row = await rowById('members', world.retired.id);
        await update('members', world.retired.id, { version: Number(row?.version) + 1 });
      },
      once: false,
    });

    await expectCode(
      await reactivateMember(onStore(phone, { store }), world.retired.id),
      409,
      'conflict',
    );

    expect(guardedBatches()).toBe(3);
    expect((await rowById('members', world.retired.id))?.status).toBe('retired');
    expect(await types()).toEqual([]);
  });

  it('E01-REQ-69: cannot stop their retirement by saving their profile between every attempt', async () => {
    const { world, admin } = await atEntry();
    const own = await phoneOf(admin, world.kid, world.codeA.id);
    const { store } = hookedStore({ before: savingProfile(own.phone), once: false });

    await retired(onStore(admin, { store }), world.kid.id);

    expect((await rowById('members', world.kid.id))?.status).toBe('retired');
    expect(await openPeriods(world.kid.id)).toHaveLength(1);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await types()).toEqual(['member_retired']);
  });
});
