/**
 * The permission matrix of the three routes of slice A of story 1.3 and the order of the refusals
 * (design, «Matriz de permisos» and «Orden de una petición»).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf, passOf } from '../support/admin';
import { type Browser, newBrowser, setCookies } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectCode, verifyPin } from '../support/entry-and-me';
import { fillFamily, seedRoles, signInAs } from '../support/families';
import { rowById, snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import {
  ADMINISTRATORS,
  actingAs,
  addMember,
  COMMANDS,
  NEW_MEMBER,
  ON_A_MEMBER,
  renameMember,
  resetPin,
} from '../support/members';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

type World = Awaited<ReturnType<typeof seedRoles>>;

describe('POST /api/families/{id}/members: who may add', () => {
  it('E01-REQ-63: a family admin adds to their own Family', async () => {
    const { world, phone } = await actingAs('tutor');

    expect((await addMember(phone, world.familyA.id)).status).toBe(201);
  });

  it('E01-REQ-66: a family admin gets forbidden for another Family, and nothing is added', async () => {
    const { world, phone } = await actingAs('tutor');
    const before = await snapshotExceptRenewal();

    await expectCode(await addMember(phone, world.familyB.id), 403, 'forbidden');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it.each(['familyA', 'familyB'] as const)(
    'E01-REQ-67: the clan admin adds to %s',
    async (which) => {
      const { world, phone } = await actingAs('admin');

      expect((await addMember(phone, world[which].id)).status).toBe(201);
    },
  );

  it.each(ADMINISTRATORS)(
    'E01-REQ-63, E01-REQ-67: for the %s a Family that does not exist is not_found',
    async (who) => {
      const { phone } = await actingAs(who);
      const before = await snapshotExceptRenewal();

      await expectCode(await addMember(phone, AN_UNKNOWN_ID), 404, 'not_found');
      await expectCode(await addMember(phone, 'no-es-un-id'), 404, 'not_found');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );
});

/** Whom each command is about, and what each administrator gets for it. */
const TARGETS: readonly (readonly [
  string,
  (world: World) => Promise<string> | string,
  { tutor: string; admin: string },
])[] = [
  ['a member of the first Family', (w) => w.kid.id, { tutor: '200', admin: '200' }],
  ['a member of another Family', (w) => w.other.id, { tutor: '403 forbidden', admin: '200' }],
  [
    'another family admin of the first Family',
    async (w) => (await seedMember(w.familyA.id, { name: 'Vera', role: 'family_admin' })).id,
    { tutor: '403 forbidden', admin: '200' },
  ],
  [
    'a family admin of another Family',
    (w) => w.otherTutor.id,
    { tutor: '403 forbidden', admin: '200' },
  ],
  ['the clan admin', (w) => w.admin.id, { tutor: '403 forbidden', admin: '403 forbidden' }],
  ['the family admin themselves', (w) => w.tutor.id, { tutor: '403 forbidden', admin: '200' }],
  ['a retired Member', (w) => w.retired.id, { tutor: '404 not_found', admin: '404 not_found' }],
  [
    'a retired member of the first Family',
    async (w) => (await seedMember(w.familyA.id, { name: 'Vera', retired: true })).id,
    { tutor: '404 not_found', admin: '404 not_found' },
  ],
  ['an id of nobody', () => AN_UNKNOWN_ID, { tutor: '404 not_found', admin: '404 not_found' }],
  ['a text that is no id', () => 'no-es-un-id', { tutor: '404 not_found', admin: '404 not_found' }],
];

describe.each(ON_A_MEMBER)('%s: about whom', (_action, command) => {
  for (const who of ADMINISTRATORS) {
    it.each(TARGETS)(
      `E01-REQ-64, E01-REQ-65, E01-REQ-66, E01-REQ-67: by the ${who}, about %s`,
      async (_name, target, expected) => {
        const { world, phone } = await actingAs(who);
        const id = await target(world);
        const before = await snapshotExceptRenewal();

        const response = await command(phone, id);

        expect(await answerOf(response)).toBe(expected[who]);
        expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
        if (response.status !== 200) expect(await snapshotExceptRenewal()).toEqual(before);
      },
    );
  }
});

describe('who may do nothing of it', () => {
  it.each(COMMANDS)('E01-REQ-66: %s by a plain member is forbidden', async (_name, command) => {
    const world = await seedRoles();
    const phone = newBrowser();
    await signInAs(phone, world.kid, world.codeA.id);
    const target = await seedMember(world.familyA.id, { name: 'Vera' });
    const before = await snapshotExceptRenewal();

    await expectCode(await command(phone, world.familyA.id, target.id), 403, 'forbidden');
    // A role without the action never learns whether something exists (design, decision of epic).
    await expectCode(await command(phone, AN_UNKNOWN_ID, AN_UNKNOWN_ID), 403, 'forbidden');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it.each(COMMANDS)(
    'E01-REQ-63, E01-REQ-64, E01-REQ-65: %s without a session is unauthenticated',
    async (_name, command) => {
      const world = await seedRoles();
      const bare = newBrowser();
      const withAPass = newBrowser();
      await withPass(withAPass, world.familyA.id, world.codeA.id);
      const before = await snapshot();

      for (const phone of [bare, withAPass]) {
        await expectCode(
          await command(phone, world.familyA.id, world.kid.id),
          401,
          'unauthenticated',
        );
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  for (const who of ADMINISTRATORS) {
    it.each(COMMANDS)(
      `E01-REQ-66: %s by the ${who} with a temporary PIN is forbidden`,
      async (_name, command) => {
        const { world, phone, actor } = await actingAs(who);
        await update('members', actor.id, { pin_temporary: 1 });
        const before = await snapshotExceptRenewal();

        await expectCode(await command(phone, world.familyA.id, world.kid.id), 403, 'forbidden');

        expect(await snapshotExceptRenewal()).toEqual(before);
      },
    );
  }
});

describe('a PIN written more than 10 minutes ago', () => {
  for (const who of ADMINISTRATORS) {
    it.each(COMMANDS)(
      `E01-REQ-63, E01-REQ-64, E01-REQ-65: %s by the ${who} asks for it and changes nothing`,
      async (_name, command) => {
        const { world, phone } = await actingAs(who, {}, 'stale');
        const before = await snapshotExceptRenewal();

        await expectCode(await command(phone, world.familyA.id, world.kid.id), 403, 'pin_required');

        expect(await snapshotExceptRenewal()).toEqual(before);
      },
    );
  }

  it('E01-REQ-63: once it is written again the family admin adds', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');
    await expectCode(await addMember(phone, world.familyA.id), 403, 'pin_required');

    expect((await verifyPin(phone, PIN)).status).toBe(200);

    expect((await addMember(phone, world.familyA.id)).status).toBe(201);
  });

  it('E01-REQ-63: it comes before family_full and before name_taken', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');
    const body = { ...NEW_MEMBER, displayName: 'Bruno' };

    await expectCode(await addMember(phone, world.familyA.id, body), 403, 'pin_required');
    await fillFamily(world.familyA.id);
    await expectCode(await addMember(phone, world.familyA.id, body), 403, 'pin_required');
  });

  it('E01-REQ-64: it comes before name_taken of a rename', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');

    await expectCode(await renameMember(phone, world.kid.id, 'Alba'), 403, 'pin_required');
  });

  it('E01-REQ-66: the refusals by scope and not_found come before it', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');

    await expectCode(await addMember(phone, world.familyB.id), 403, 'forbidden');
    await expectCode(await renameMember(phone, world.other.id), 403, 'forbidden');
    await expectCode(await resetPin(phone, world.admin.id), 403, 'forbidden');
    await expectCode(await resetPin(phone, AN_UNKNOWN_ID), 404, 'not_found');
  });

  it('E01-REQ-63: a pass alone, without a session, stays unauthenticated', async () => {
    const world = await seedRoles();
    const stranger = newBrowser();
    const { phone } = await passOf(stranger, world.familyA.id, world.codeA.id);

    await expectCode(await addMember(phone, world.familyA.id), 401, 'unauthenticated');
  });

  it('E01-REQ-65: a reset refused for it closes no session of the Member', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');
    const kid: Browser = newBrowser();
    const { session } = await signInAs(kid, world.kid, world.codeA.id);

    await expectCode(await resetPin(phone, world.kid.id), 403, 'pin_required');

    expect(await rowById('sessions', session.id)).toBeDefined();
  });
});

describe('a body that is not valid', () => {
  it.each([
    ['familyMembers.add', (w: World) => `/api/families/${w.familyA.id}/members`],
    ['member.rename', (w: World) => `/api/members/${w.kid.id}/rename`],
    ['member.resetPin', (w: World) => `/api/members/${w.kid.id}/reset-pin`],
  ] as const)(
    'E01-REQ-63, E01-REQ-64, E01-REQ-65: gives %s validation_failed before the session, the role and the recent PIN',
    async (_name, pathOf) => {
      const { world, phone } = await actingAs('tutor', {}, 'stale');
      const plain = newBrowser();
      await signInAs(plain, world.kid, world.codeA.id);

      for (const caller of [newBrowser(), plain, phone]) {
        const response = await caller.post(pathOf(world), { unknown: true });
        expect(await answerOf(response)).toBe('422 validation_failed');
      }
    },
  );
});
