/** The races of «Carreras» of the design that reach administration, and the guard of the actor. */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  annulCode,
  answerOf,
  asClanAdmin,
  closeSessions,
  createFamily,
  issueCode,
  issuedCode,
  NEW_CLAN_NAME,
  NEW_FAMILY,
  passOf,
  phoneOf,
  type Roles,
  redeemStatus,
  renameClan,
  sameBrowser,
  setRole,
} from '../support/admin';
import { Browser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { createProfile, expectCode, redeem, updateProfile } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { codesOf, passesOf, sessionsOf } from '../support/families';
import { rowById, rows, snapshot, update } from '../support/inspect';
import { savingProfile } from '../support/members';
import { securityEvents } from '../support/pin-session';
import { seedFamily } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { CODE_B, login, PIN } from '../support/world';

beforeEach(resetDatabase);

const types = async () => (await securityEvents()).map((event) => event.type);
const activeCodes = async (familyId: string) =>
  (await codesOf(familyId)).filter((code) => code.status === 'active');

describe('two at once', () => {
  it('E01-REQ-43: two «Emitir otro» both answer a code, and only one of the two works', async () => {
    const { world, admin } = await asClanAdmin();

    const answers = await Promise.all([
      issueCode(admin, world.familyB.id),
      issueCode(admin, world.familyB.id),
    ]);

    const codes = [
      await issuedCode(answers[0] as Response),
      await issuedCode(answers[1] as Response),
    ];
    expect(await activeCodes(world.familyB.id)).toHaveLength(1);
    const statuses = [];
    for (const code of codes) statuses.push(await redeemStatus(admin, code));
    expect(statuses.sort()).toEqual([200, 401]);
    expect(await types()).toEqual(['family_code_issued', 'family_code_issued']);
  });

  it('E01-REQ-44: two «Anular» give one 200 and one state_changed', async () => {
    const { world, admin } = await asClanAdmin();

    const answers = await Promise.all([
      annulCode(admin, world.familyB.id),
      annulCode(admin, world.familyB.id),
    ]);

    expect((await Promise.all(answers.map(answerOf))).sort()).toEqual(['200', '409 state_changed']);
    expect(await types()).toEqual(['family_code_annulled']);
  });

  it('E01-REQ-53: two changes to the same role give one 200 and one state_changed', async () => {
    const { world, admin } = await asClanAdmin();

    const answers = await Promise.all([
      setRole(admin, world.other.id, 'family_admin'),
      setRole(admin, world.other.id, 'family_admin'),
    ]);

    expect((await Promise.all(answers.map(answerOf))).sort()).toEqual(['200', '409 state_changed']);
    expect(await types()).toEqual(['member_role_changed']);
  });

  it('E01-REQ-42: two Families with one name give one Family and one name_taken', async () => {
    const { admin } = await asClanAdmin();

    const answers = await Promise.all([
      createFamily(admin, NEW_FAMILY),
      createFamily(admin, NEW_FAMILY.toUpperCase()),
    ]);

    expect((await Promise.all(answers.map(answerOf))).sort()).toEqual(['201', '409 name_taken']);
    expect(await rows('families')).toHaveLength(3);
    expect(await rows('family_codes')).toHaveLength(3);
    expect(await types()).toEqual(['family_created']);
  });

  it('E01-REQ-42: a name taken between the read and the batch is name_taken, without a code', async () => {
    const { world, admin } = await asClanAdmin();
    const { store, guardedBatches } = hookedStore({
      before: () => seedFamily(world.clan.id, NEW_FAMILY),
    });

    await expectCode(
      await createFamily(sameBrowser(admin, { store }), NEW_FAMILY),
      409,
      'name_taken',
    );

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await rows('family_codes')).toHaveLength(2);
    expect(await types()).toEqual([]);
  });
});

describe('a code replaced or annulled while somebody uses the Family', () => {
  it.each([
    ['replaced', issueCode],
    ['annulled', annulCode],
  ])(
    'E01-REQ-43, E01-REQ-44: a code %s between the read and the batch of a redemption refuses it',
    async (_name, command) => {
      const { world, admin } = await asClanAdmin();
      const { store } = hookedStore({ before: () => command(admin, world.familyB.id) });
      const phone = new Browser(sameBrowser(admin, { store }).app);

      await expectCode(await redeem(phone, CODE_B), 401, 'family_code_invalid');

      expect(await passesOf(world.familyB.id)).toEqual([]);
    },
  );

  it.each([
    ['replacing keeps', issueCode, 'active'],
    ['annulling annuls', annulCode, 'annulled'],
  ])(
    'E01-REQ-43, E01-REQ-44: a redemption that commits first: %s its pass',
    async (_name, command, status) => {
      const { world, admin } = await asClanAdmin();
      const phone = new Browser(admin.app);
      const { store } = hookedStore({ before: () => redeem(phone, CODE_B) });

      expect((await command(sameBrowser(admin, { store }), world.familyB.id)).status).toBe(200);

      expect((await passesOf(world.familyB.id)).map((pass) => pass.status)).toEqual([status]);
    },
  );

  it.each([
    ['entering', (phone: Browser, world: Roles) => login(phone, world.other.id, PIN)],
    ['creating a profile', (phone: Browser) => createProfile(phone)],
  ])(
    'E01-REQ-44: annulled while somebody is %s: the entry that comes later is unauthenticated',
    async (_name, enter) => {
      const { world, admin } = await asClanAdmin();
      const { pass } = await passOf(admin, world.familyB.id, world.codeB.id);
      const { store } = hookedStore({ before: () => annulCode(admin, world.familyB.id) });
      const phone = new Browser(sameBrowser(admin, { store }).app, { '__Host-device': pass.token });

      await expectCode(await enter(phone, world), 401, 'unauthenticated');

      expect(await sessionsOf(world.other.id)).toEqual([]);
      expect((await rows('members')).filter((m) => m.display_name === 'Dora')).toEqual([]);
    },
  );

  it.each([
    ['entering', (phone: Browser, world: Roles) => login(phone, world.other.id, PIN)],
    ['creating a profile', (phone: Browser) => createProfile(phone)],
  ])(
    'E01-REQ-44: annulled after somebody was %s: the session goes on and the pass is annulled',
    async (_name, enter) => {
      const { world, admin } = await asClanAdmin();
      const { phone, pass } = await passOf(admin, world.familyB.id, world.codeB.id);
      const { store } = hookedStore({ before: () => enter(phone, world) });

      expect((await annulCode(sameBrowser(admin, { store }), world.familyB.id)).status).toBe(200);

      expect((await phone.get('/api/me')).status).toBe(200);
      expect((await rowById('device_passes', pass.id))?.status).toBe('annulled');
    },
  );
});

const COMMANDS = [
  ['families.create', (admin: Browser) => createFamily(admin, NEW_FAMILY)],
  ['familyCode.issue', (admin: Browser, world: Roles) => issueCode(admin, world.familyB.id)],
  ['familyCode.annul', (admin: Browser, world: Roles) => annulCode(admin, world.familyB.id)],
  [
    'familySessions.close',
    (admin: Browser, world: Roles) => closeSessions(admin, world.familyB.id),
  ],
  [
    'member.setRole',
    (admin: Browser, world: Roles) => setRole(admin, world.other.id, 'family_admin'),
  ],
  ['clan.rename', (admin: Browser) => renameClan(admin, NEW_CLAN_NAME)],
] as const;

describe('the command of somebody who stops being clan admin while it is in flight (AD-25)', () => {
  it.each(COMMANDS)(
    'E01-REQ-37: %s is unauthenticated and changes nothing',
    async (_name, command) => {
      const { world, admin } = await asClanAdmin();
      await phoneOf(admin, world.other, world.codeB.id);
      let after: Awaited<ReturnType<typeof snapshot>> | undefined;
      const { store, guardedBatches } = hookedStore({
        // No route takes the role from the clan admin: this is what `member.setRole` does to others.
        before: async () => {
          await update('members', world.admin.id, { role: 'member' });
          await testEnv.DB.prepare('DELETE FROM sessions WHERE member_id = ?')
            .bind(world.admin.id)
            .run();
          after = await snapshot();
        },
      });

      await expectCode(await command(sameBrowser(admin, { store }), world), 401, 'unauthenticated');

      expect(guardedBatches(), 'the command commits with guards').toBeGreaterThan(0);
      expect(await snapshot()).toEqual(after);
    },
  );

  it('E01-REQ-37: a change of one’s own data in flight does nothing once the role is changed', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.other, world.codeB.id);
    const { store } = hookedStore({
      before: () => setRole(admin, world.other.id, 'family_admin'),
    });

    await expectCode(
      await updateProfile(sameBrowser(phone, { store }), { displayName: 'Gala' }),
      401,
      'unauthenticated',
    );

    expect((await rowById('members', world.other.id))?.display_name).toBe('Clara');
  });
});

describe('the Family changes under a command', () => {
  const bump = async (familyId: string) => {
    const row = await rowById('families', familyId);
    await update('families', familyId, { version: Number(row?.version) + 1 });
  };

  it.each([
    ['familyCode.issue', issueCode, 'family_code_issued'],
    ['familyCode.annul', annulCode, 'family_code_annulled'],
  ])(
    'E01-REQ-43, E01-REQ-44: %s tries again and records one event',
    async (_name, command, type) => {
      const { world, admin } = await asClanAdmin();
      const { store, guardedBatches } = hookedStore({ before: () => bump(world.familyB.id) });

      expect((await command(sameBrowser(admin, { store }), world.familyB.id)).status).toBe(200);

      expect(guardedBatches()).toBe(2);
      expect(await types()).toEqual([type]);
    },
  );

  it.each([
    ['familyCode.issue', issueCode],
    ['familyCode.annul', annulCode],
  ])(
    'E01-REQ-43, E01-REQ-44: %s gives up with conflict after three attempts, without changes',
    async (_name, command) => {
      const { world, admin } = await asClanAdmin();
      const codes = await codesOf(world.familyB.id);
      const { store, guardedBatches } = hookedStore({
        before: () => bump(world.familyB.id),
        once: false,
      });

      await expectCode(
        await command(sameBrowser(admin, { store }), world.familyB.id),
        409,
        'conflict',
      );

      expect(guardedBatches()).toBe(3);
      expect(await codesOf(world.familyB.id)).toEqual(codes);
      expect(await types()).toEqual([]);
    },
  );
});

describe('a family admin who keeps saving their profile', () => {
  /** The administrator of the second Family, on a phone of their own. */
  async function saving() {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.otherTutor, world.codeB.id);
    return { world, admin, save: savingProfile(phone) };
  }

  const expectDismissed = async ({ id }: { id: string }) => {
    expect((await rowById('members', id))?.role).toBe('member');
    expect(await sessionsOf(id)).toEqual([]);
    expect(await types()).toEqual(['member_role_changed']);
  };

  it('E01-REQ-53: cannot stop their dismissal by saving before every batch', async () => {
    const { world, admin, save } = await saving();
    const { store } = hookedStore({ before: save, once: false });

    const response = await setRole(sameBrowser(admin, { store }), world.otherTutor.id, 'member');

    expect(await answerOf(response)).toBe('200');
    await expectDismissed(world.otherTutor);
  });

  it('E01-REQ-53: nor by saving after every time that they are judged', async () => {
    const { world, admin, save } = await saving();
    const { store: real } = hookedStore({});
    const store: typeof real = {
      ping: () => real.ping(),
      commitBatch: (batch) => real.commitBatch(batch),
      async query<Row>(...[sql, params]: Parameters<typeof real.query>): Promise<Row[]> {
        const found = await real.query<Row>(sql, params);
        // What the `{id}` of the route points to, which the policy judges next.
        if (/^SELECT id, family_id, role, status, version FROM members/.test(sql)) await save();
        return found;
      },
    };

    const response = await setRole(sameBrowser(admin, { store }), world.otherTutor.id, 'member');

    expect(await answerOf(response)).toBe('200');
    await expectDismissed(world.otherTutor);
  });
});
