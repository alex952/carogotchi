/**
 * The rows of «Carreras» of the design that reach slice A of story 1.3, and the guard of who acts
 * (E01-REQ-112). `hookedStore` runs the other command between the read and the batch.
 */
import { meSchema } from '@caromagotchi/contracts/auth';
import { emptySchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf, phoneOf, setRole } from '../support/admin';
import { Browser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { changePin, expectCode, expectStoredPin } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { fillFamily, membersOf, sessionsOf, signInAs } from '../support/families';
import { rowById, snapshot, update } from '../support/inspect';
import {
  ADMINISTRATORS,
  actingAs,
  added,
  addMember,
  COMMANDS,
  NEW_MEMBER,
  ON_A_MEMBER,
  onStore,
  renameMember,
  resetPin,
  savingProfile,
  temporaryPinOf,
} from '../support/members';
import { expectIncorrect, securityEvents } from '../support/pin-session';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { expectOk, login, PIN, THIRD_PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

const types = async () => (await securityEvents()).map((event) => event.type);
const activeOf = async (familyId: string) =>
  (await membersOf(familyId)).filter((m) => m.status === 'active');
const answers = async (both: Response[]) => (await Promise.all(both.map(answerOf))).sort();

describe('two at once', () => {
  it('E01-REQ-63: two additions for the last place give one 201 and one family_full', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id, 11);

    const both = await Promise.all([
      addMember(phone, world.familyA.id),
      addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName: 'Nico' }),
    ]);

    expect(await answers(both)).toEqual(['201', '409 family_full']);
    expect(await activeOf(world.familyA.id)).toHaveLength(12);
    expect(await types()).toEqual(['member_added']);
  });

  it('E01-REQ-63: two additions of one name give one Member and one name_taken', async () => {
    const { world, phone } = await actingAs('tutor');

    const both = await Promise.all([
      addMember(phone, world.familyA.id),
      addMember(phone, world.familyA.id, { ...NEW_MEMBER, displayName: 'PEQUE' }),
    ]);

    expect(await answers(both)).toEqual(['201', '409 name_taken']);
    expect(await activeOf(world.familyA.id)).toHaveLength(4);
    expect(await types()).toEqual(['member_added']);
  });

  it('E01-REQ-64: two renames to one name give one 200 and one name_taken', async () => {
    const { world, phone } = await actingAs('admin');
    const vera = await seedMember(world.familyA.id, { name: 'Vera' });

    const both = await Promise.all([
      renameMember(phone, world.kid.id),
      renameMember(phone, vera.id),
    ]);

    expect(await answers(both)).toEqual(['200', '409 name_taken']);
    expect(await types()).toEqual(['member_renamed']);
  });
});

describe('taken between the read and the batch', () => {
  it('E01-REQ-63: the last place gives family_full, without an event', async () => {
    const { world, phone } = await actingAs('tutor');
    await fillFamily(world.familyA.id, 11);
    const { store, guardedBatches } = hookedStore({
      before: () => seedMember(world.familyA.id, { name: 'Vera' }),
    });

    await expectCode(
      await addMember(onStore(phone, { store }), world.familyA.id),
      409,
      'family_full',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await activeOf(world.familyA.id)).toHaveLength(12);
    expect(await types()).toEqual([]);
  });

  it.each([
    [
      'familyMembers.add',
      (phone: Browser, familyId: string, _id: string) => addMember(phone, familyId),
    ],
    [
      'member.rename',
      (phone: Browser, _familyId: string, id: string) => renameMember(phone, id, 'Peque'),
    ],
  ] as const)('E01-REQ-63, E01-REQ-64: the name gives %s name_taken', async (_name, command) => {
    const { world, phone } = await actingAs('tutor');
    const { store, guardedBatches } = hookedStore({
      before: () => seedMember(world.familyA.id, { name: 'Peque' }),
    });

    await expectCode(
      await command(onStore(phone, { store }), world.familyA.id, world.kid.id),
      409,
      'name_taken',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    expect((await rowById('members', world.kid.id))?.display_name).toBe('Bruno');
    expect(await types()).toEqual([]);
  });
});

/** The reset of the family admin, on the app of the phone that is racing it. */
async function raced() {
  const { world, phone } = await actingAs('tutor');
  const kid = new Browser(phone.app);
  await withPass(kid, world.familyA.id, world.codeA.id);
  return { world, admin: phone, kid };
}

describe('a reset against the Member', () => {
  it('E01-REQ-65: committed while the Member enters with the old PIN, gives pin_incorrect', async () => {
    const { world, admin, kid } = await raced();
    let temporaryPin = '';
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        temporaryPin = await temporaryPinOf(await resetPin(admin, world.kid.id));
      },
    });

    await expectIncorrect(await login(onStore(kid, { store }), world.kid.id, PIN));

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    await expectStoredPin(world.kid.id, temporaryPin);
  });

  it('E01-REQ-134: after the Member entered and before the batch of the reset, deletes that session', async () => {
    const { world, admin, kid } = await raced();
    const { store } = hookedStore({
      before: async () => {
        expect((await login(kid, world.kid.id, PIN)).status).toBe(200);
      },
    });

    const temporaryPin = await temporaryPinOf(
      await resetPin(onStore(admin, { store }), world.kid.id),
    );

    expect(await sessionsOf(world.kid.id)).toEqual([]);
    await expectStoredPin(world.kid.id, temporaryPin);
    await expectCode(await kid.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-65, E01-REQ-134: at the same time as the entry, leaves no session', async () => {
    const { world, admin, kid } = await raced();

    const [entry, reset] = await Promise.all([
      login(kid, world.kid.id, PIN),
      resetPin(admin, world.kid.id),
    ]);

    expect(reset.status).toBe(200);
    expect(['200', '401 pin_incorrect']).toContain(await answerOf(entry));
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('E01-REQ-65: committed while the Member changes their PIN, stands', async () => {
    const { world, admin } = await raced();
    const own = await phoneOf(admin, world.kid, world.codeA.id);
    let temporaryPin = '';
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        temporaryPin = await temporaryPinOf(await resetPin(admin, world.kid.id));
      },
    });

    await expectCode(
      await changePin(onStore(own.phone, { store }), PIN, THIRD_PIN),
      401,
      'unauthenticated',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    await expectStoredPin(world.kid.id, temporaryPin);
    expect((await rowById('members', world.kid.id))?.pin_temporary).toBe(1);
  });

  it('E01-REQ-65: after a change of PIN committed before its batch, replaces that PIN', async () => {
    const { world, admin } = await raced();
    const own = await phoneOf(admin, world.kid, world.codeA.id);
    const { store } = hookedStore({
      before: async () => {
        expect((await changePin(own.phone, PIN, THIRD_PIN)).status).toBe(200);
      },
    });

    const temporaryPin = await temporaryPinOf(
      await resetPin(onStore(admin, { store }), world.kid.id),
    );

    await expectStoredPin(world.kid.id, temporaryPin);
    expect((await rowById('members', world.kid.id))?.pin_temporary).toBe(1);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });

  it('E01-REQ-65: the choice of a PIN that follows the reset is the one that stays', async () => {
    const { world, admin, kid } = await raced();
    const temporaryPin = await temporaryPinOf(await resetPin(admin, world.kid.id));
    await login(kid, world.kid.id, temporaryPin);
    const chosen = temporaryPin === THIRD_PIN ? PIN : THIRD_PIN;

    await expectOk(await kid.post('/api/me/pin/choose', { newPin: chosen }), emptySchema);

    expect((await expectOk(await kid.get('/api/me'), meSchema)).mustChoosePin).toBe(false);
    await expectStoredPin(world.kid.id, chosen);
  });
});

describe('the target changes under a command', () => {
  /** What `member.setRole` does, by the clan admin of the same world. */
  async function promotion(world: Awaited<ReturnType<typeof actingAs>>['world'], phone: Browser) {
    const clanAdmin = new Browser(phone.app);
    await signInAs(clanAdmin, world.admin, world.codeA.id);
    return async () => {
      expect((await setRole(clanAdmin, world.kid.id, 'family_admin')).status).toBe(200);
    };
  }

  it.each(ON_A_MEMBER)(
    'E01-REQ-66: %s by a family admin is forbidden once the Member is named family admin',
    async (_name, command) => {
      const { world, phone } = await actingAs('tutor');
      const { store, guardedBatches } = hookedStore({ before: await promotion(world, phone) });

      await expectCode(await command(onStore(phone, { store }), world.kid.id), 403, 'forbidden');

      expect(guardedBatches()).toBeGreaterThan(0);
      const row = await rowById('members', world.kid.id);
      expect(row).toMatchObject({
        display_name: 'Bruno',
        pin_hmac: world.kid.pin_hmac,
        pin_temporary: 0,
      });
      expect(await types()).toEqual(['member_role_changed']);
    },
  );

  const retire = (memberId: string, version: number) => async () => {
    await update('members', memberId, {
      status: 'retired',
      pin_hmac: null,
      pin_salt: null,
      version: version + 1,
    });
  };

  it.each(ON_A_MEMBER)(
    'E01-REQ-64, E01-REQ-65: %s of a Member retired meanwhile is not_found',
    async (_name, command) => {
      const { world, phone } = await actingAs('admin');
      const { store } = hookedStore({
        before: retire(world.kid.id, Number(world.kid.version)),
      });

      await expectCode(await command(onStore(phone, { store }), world.kid.id), 404, 'not_found');

      expect(await rowById('members', world.kid.id)).toMatchObject({
        status: 'retired',
        display_name: 'Bruno',
        pin_hmac: null,
      });
      expect(await types()).toEqual([]);
    },
  );
});

const CHANGES = [
  ['is retired', { status: 'retired', pin_hmac: null, pin_salt: null }],
  ['loses the role', { role: 'member' }],
] as const;

describe.each(ADMINISTRATORS)('the command of the %s while it is in flight', (who) => {
  describe.each(CHANGES)('when whoever acts %s (E01-REQ-112)', (_how, change) => {
    it.each(COMMANDS)(
      'E01-REQ-112: %s is unauthenticated and changes nothing',
      async (_name, command) => {
        const { world, phone, actor } = await actingAs(who);
        let after: Awaited<ReturnType<typeof snapshot>> | undefined;
        const { store, guardedBatches } = hookedStore({
          before: async () => {
            await update('members', actor.id, change);
            await testEnv.DB.prepare('DELETE FROM sessions WHERE member_id = ?')
              .bind(actor.id)
              .run();
            after = await snapshot();
          },
        });

        await expectCode(
          await command(onStore(phone, { store }), world.familyA.id, world.kid.id),
          401,
          'unauthenticated',
        );

        expect(guardedBatches(), 'the command commits with guards').toBeGreaterThan(0);
        expect(await snapshot()).toEqual(after);
      },
    );
  });
});

describe('a Member who keeps changing', () => {
  it('E01-REQ-64: a rename gives up with conflict after three attempts, without changes', async () => {
    const { world, phone } = await actingAs('tutor');
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        const row = await rowById('members', world.kid.id);
        await update('members', world.kid.id, { version: Number(row?.version) + 1 });
      },
      once: false,
    });

    await expectCode(await renameMember(onStore(phone, { store }), world.kid.id), 409, 'conflict');

    expect(guardedBatches()).toBe(3);
    expect((await rowById('members', world.kid.id))?.display_name).toBe('Bruno');
    expect(await types()).toEqual([]);
  });

  it('E01-REQ-65: cannot stop a reset by saving their profile between every attempt', async () => {
    const { world, admin } = await raced();
    const own = await phoneOf(admin, world.kid, world.codeA.id);
    const { store } = hookedStore({ before: savingProfile(own.phone), once: false });

    const temporaryPin = await temporaryPinOf(
      await resetPin(onStore(admin, { store }), world.kid.id),
    );

    await expectStoredPin(world.kid.id, temporaryPin);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await types()).toEqual(['member_pin_reset']);
  });

  it('E01-REQ-63: an addition to a Family that only changes its version still adds once', async () => {
    const { world, phone } = await actingAs('tutor');
    const { store } = hookedStore({
      before: () => update('families', world.familyA.id, { version: 99 }),
    });

    await added(await addMember(onStore(phone, { store }), world.familyA.id));

    expect(await types()).toEqual(['member_added']);
  });
});
