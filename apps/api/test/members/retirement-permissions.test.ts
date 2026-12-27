/** The permission matrix of the three routes of slice B and the order of the refusals. */
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { type Browser, newBrowser, setCookies } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectCode, verifyPin } from '../support/entry-and-me';
import { fillFamily, seedRoles, signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import { ADMINISTRATORS, actingAs } from '../support/members';
import { listRetired, reactivateMember, retireMember } from '../support/retirement';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);

type World = Awaited<ReturnType<typeof seedRoles>>;
type Target = (world: World) => Promise<string> | string;

const newcomer =
  (familyOf: (w: World) => string, role: 'member' | 'family_admin', retired: boolean): Target =>
  async (world) =>
    (await seedMember(familyOf(world), { name: 'Vera', role, retired })).id;
const first = (w: World) => w.familyA.id;
const second = (w: World) => w.familyB.id;

/** Whom the retirement is about, and what each administrator gets for it. */
const TARGETS: readonly (readonly [string, Target, { tutor: string; admin: string }])[] = [
  ['a member of the first Family', (w) => w.kid.id, { tutor: '200', admin: '200' }],
  ['a member of another Family', (w) => w.other.id, { tutor: '403 forbidden', admin: '200' }],
  [
    'another family admin of the first Family',
    newcomer(first, 'family_admin', false),
    { tutor: '403 forbidden', admin: '200' },
  ],
  [
    'a family admin of another Family',
    (w) => w.otherTutor.id,
    { tutor: '403 forbidden', admin: '200' },
  ],
  ['the clan admin', (w) => w.admin.id, { tutor: '403 forbidden', admin: '403 forbidden' }],
  ['the family admin themselves', (w) => w.tutor.id, { tutor: '403 forbidden', admin: '200' }],
  [
    'a retired member of the first Family',
    newcomer(first, 'member', true),
    { tutor: '409 state_changed', admin: '409 state_changed' },
  ],
  [
    'a retired member of another Family',
    (w) => w.retired.id,
    { tutor: '404 not_found', admin: '409 state_changed' },
  ],
  [
    'a retired family admin of the first Family',
    newcomer(first, 'family_admin', true),
    { tutor: '404 not_found', admin: '409 state_changed' },
  ],
  [
    'a retired family admin of another Family',
    newcomer(second, 'family_admin', true),
    { tutor: '404 not_found', admin: '409 state_changed' },
  ],
  ['an id of nobody', () => AN_UNKNOWN_ID, { tutor: '404 not_found', admin: '404 not_found' }],
  ['a text that is no id', () => 'no-es-un-id', { tutor: '404 not_found', admin: '404 not_found' }],
];

describe('member.retire: about whom', () => {
  for (const who of ADMINISTRATORS) {
    it.each(TARGETS)(
      `E01-REQ-66, E01-REQ-67, E01-REQ-109, E01-REQ-110: by the ${who}, about %s`,
      async (_name, target, expected) => {
        const { world, phone } = await actingAs(who);
        const id = await target(world);
        const before = await snapshotExceptRenewal();

        const response = await retireMember(phone, id);

        expect(await answerOf(response)).toBe(expected[who]);
        expect(setCookies(response).filter((c) => c.name === '__Host-session')).toEqual([]);
        if (response.status !== 200) expect(await snapshotExceptRenewal()).toEqual(before);
      },
    );
  }
});

const REACTIVATIONS: readonly (readonly [string, Target, string])[] = [
  ['a retired Member', (w) => w.retired.id, '200'],
  ['an active member', (w) => w.kid.id, '409 state_changed'],
  ['an active family admin', (w) => w.tutor.id, '409 state_changed'],
  ['the clan admin', (w) => w.admin.id, '409 state_changed'],
  ['an id of nobody', () => AN_UNKNOWN_ID, '404 not_found'],
  ['a text that is no id', () => 'no-es-un-id', '404 not_found'],
];

describe('member.reactivate and retiredMembers.list: clan admin only', () => {
  it.each(REACTIVATIONS)(
    'E01-REQ-72, E01-REQ-109: the clan admin reactivating %s',
    async (_name, target, expected) => {
      const { world, phone } = await actingAs('admin');

      expect(await answerOf(await reactivateMember(phone, await target(world)))).toBe(expected);
    },
  );

  it.each(REACTIVATIONS)(
    'E01-REQ-72: a family admin reactivating %s is forbidden',
    async (_name, target) => {
      const { world, phone } = await actingAs('tutor');
      const id = await target(world);
      const before = await snapshotExceptRenewal();

      await expectCode(await reactivateMember(phone, id), 403, 'forbidden');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-72: a family admin of their own retired Member is forbidden too', async () => {
    const { world, phone } = await actingAs('tutor');
    const own = await seedMember(world.familyA.id, { name: 'Vera', retired: true });

    await expectCode(await reactivateMember(phone, own.id), 403, 'forbidden');
  });

  it('E01-REQ-72: a family admin asking for the list is forbidden', async () => {
    const { phone } = await actingAs('tutor');

    await expectCode(await listRetired(phone), 403, 'forbidden');
  });
});

const COMMANDS = [
  ['member.retire', (phone: Browser, world: World) => retireMember(phone, world.kid.id)],
  ['retiredMembers.list', (phone: Browser, _world: World) => listRetired(phone)],
  [
    'member.reactivate',
    (phone: Browser, world: World) => reactivateMember(phone, world.retired.id),
  ],
] as const;

describe('who may do nothing of it', () => {
  it.each(COMMANDS)(
    'E01-REQ-72, E01-REQ-66: %s by a plain member is forbidden',
    async (_n, run) => {
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world.kid, world.codeA.id);
      const before = await snapshotExceptRenewal();

      await expectCode(await run(phone, world), 403, 'forbidden');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it.each(COMMANDS)(
    'E01-REQ-72, E01-REQ-69: %s without a session is unauthenticated',
    async (_name, run) => {
      const world = await seedRoles();
      const bare = newBrowser();
      const withAPass = newBrowser();
      await withPass(withAPass, world.familyA.id, world.codeA.id);
      const before = await snapshot();

      for (const phone of [bare, withAPass]) {
        await expectCode(await run(phone, world), 401, 'unauthenticated');
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  for (const who of ADMINISTRATORS) {
    it.each(COMMANDS)(
      `E01-REQ-66: %s by the ${who} with a temporary PIN is forbidden`,
      async (_name, run) => {
        const { world, phone, actor } = await actingAs(who);
        await update('members', actor.id, { pin_temporary: 1 });
        const before = await snapshotExceptRenewal();

        await expectCode(await run(phone, world), 403, 'forbidden');

        expect(await snapshotExceptRenewal()).toEqual(before);
      },
    );
  }
});

describe('a PIN written more than 10 minutes ago', () => {
  it.each(COMMANDS)(
    'E01-REQ-69, E01-REQ-113, E01-REQ-71: %s by the clan admin asks for it and changes nothing',
    async (_name, run) => {
      const { world, phone } = await actingAs('admin', {}, 'stale');
      const before = await snapshotExceptRenewal();

      await expectCode(await run(phone, world), 403, 'pin_required');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-69: the family admin retires once it is written again', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');
    await expectCode(await retireMember(phone, world.kid.id), 403, 'pin_required');

    expect((await verifyPin(phone, PIN)).status).toBe(200);

    expect((await retireMember(phone, world.kid.id)).status).toBe(200);
  });

  it('E01-REQ-109: it comes before state_changed of a retirement', async () => {
    const { world, phone } = await actingAs('admin', {}, 'stale');

    await expectCode(await retireMember(phone, world.retired.id), 403, 'pin_required');
  });

  it('E01-REQ-109, E01-REQ-73, E01-REQ-108: it comes before the conflicts of a reactivation', async () => {
    const { world, phone } = await actingAs('admin', {}, 'stale');

    await expectCode(await reactivateMember(phone, world.other.id), 403, 'pin_required');
    await seedMember(world.familyB.id, { name: 'Retirada' });
    await expectCode(await reactivateMember(phone, world.retired.id), 403, 'pin_required');
    await fillFamily(world.familyB.id);
    await expectCode(await reactivateMember(phone, world.retired.id), 403, 'pin_required');
  });

  it('E01-REQ-66, E01-REQ-72: the refusals by scope and not_found come before it', async () => {
    const { world, phone } = await actingAs('tutor', {}, 'stale');

    await expectCode(await retireMember(phone, world.other.id), 403, 'forbidden');
    await expectCode(await retireMember(phone, world.admin.id), 403, 'forbidden');
    await expectCode(await retireMember(phone, world.retired.id), 404, 'not_found');
    await expectCode(await listRetired(phone), 403, 'forbidden');
    await expectCode(await reactivateMember(phone, world.retired.id), 403, 'forbidden');
  });

  it('E01-REQ-71, E01-REQ-69: so does not_found for the clan admin', async () => {
    const { phone } = await actingAs('admin', {}, 'stale');

    await expectCode(await reactivateMember(phone, AN_UNKNOWN_ID), 404, 'not_found');
    await expectCode(await retireMember(phone, AN_UNKNOWN_ID), 404, 'not_found');
  });
});

describe('a body that is not valid', () => {
  it.each(['retire', 'reactivate'])(
    'E01-REQ-69, E01-REQ-71: gives %s validation_failed before the session and the role',
    async (route) => {
      const { world, phone } = await actingAs('tutor', {}, 'stale');
      const plain = newBrowser();
      await signInAs(plain, world.kid, world.codeA.id);

      for (const caller of [newBrowser(), plain, phone]) {
        const response = await caller.post(`/api/members/${world.kid.id}/${route}`, {
          unknown: true,
        });
        expect(await answerOf(response)).toBe('422 validation_failed');
      }
    },
  );
});
