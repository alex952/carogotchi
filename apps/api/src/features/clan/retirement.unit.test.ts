import {
  retiredMembersResponseSchema,
  temporaryPinResponseSchema,
} from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Browser, newBrowser } from '../../../test/support/browser';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import {
  expectEvents,
  fillFamily,
  membersOf,
  passesOf,
  retirementsOf,
  seedRoles,
  sessionsOf,
  signInAs,
} from '../../../test/support/families';
import { expectedPinHmac, rowById, rows, update } from '../../../test/support/inspect';
import { outcome } from '../../../test/support/pin-session';
import { seedFamilyCode, seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { login, PIN, withPass } from '../../../test/support/world';

beforeEach(resetDatabase);

async function administering(options: Parameters<typeof newBrowser>[0] = {}) {
  const world = await seedRoles();
  const phone = newBrowser(options);
  const { pass } = await signInAs(phone, world.admin, world.codeA.id);
  return { world, phone, pass };
}

/** `meanwhile` runs between the read of the command and its batch. */
async function interrupted() {
  let between: () => Promise<unknown> = async () => {};
  const { store } = hookedStore({ before: () => between() });
  return {
    ...(await administering({ store })),
    meanwhile: (run: () => Promise<unknown>) => {
      between = run;
    },
  };
}

const retire = (browser: Browser, id: string) => browser.post(`/api/members/${id}/retire`);
const reactivate = (browser: Browser, id: string, body: object = {}) =>
  browser.post(`/api/members/${id}/reactivate`, body);
const list = async (browser: Browser) =>
  retiredMembersResponseSchema.parse(await (await browser.get('/api/members/retired')).json())
    .members;

describe('retiring a Member', () => {
  it('opens a period, erases the PIN and closes the sessions, and nothing else', async () => {
    const { world, phone, pass } = await administering();
    await update('members', world.kid.id, { pin_failed_count: 10, pin_locked_until: 1 });
    await signInAs(newBrowser(), world.kid, world.codeA.id);
    const passes = await passesOf(world.familyA.id);

    expect(await outcome(await retire(phone, world.kid.id))).toBe('ok');

    expect(await rowById('members', world.kid.id)).toEqual({
      ...world.kid,
      status: 'retired',
      pin_salt: null,
      pin_hmac: null,
      pin_temporary: 0,
      pin_failed_count: 0,
      pin_locked_until: null,
      version: 2,
    });
    expect(await retirementsOf(world.kid.id)).toMatchObject([
      { retired_at: TEST_NOW, reactivated_at: null },
    ]);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    const statuses = (all: typeof passes) => all.map(({ id, status }) => ({ id, status }));
    expect(statuses(await passesOf(world.familyA.id))).toEqual(statuses(passes));
    const event = { memberId: world.kid.id, familyId: world.familyA.id, devicePassId: pass.id };
    await expectEvents({ type: 'member_retired', ...event });

    expect(await outcome(await retire(phone, world.kid.id))).toBe('state_changed');
    await expectEvents({ type: 'member_retired', ...event });
  });

  it('leaves no session to an entry that was on its way', async () => {
    const { world, phone, meanwhile } = await interrupted();
    const kid = newBrowser({});
    await withPass(kid, world.familyA.id, world.codeA.id);
    meanwhile(() => login(kid, world.kid.id, PIN));

    expect(await outcome(await retire(phone, world.kid.id))).toBe('ok');

    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await outcome(await login(kid, world.kid.id, PIN))).toBe('not_found');
  });

  it('happens once when two are asked for', async () => {
    const { world, phone, meanwhile } = await interrupted();
    const tutor = newBrowser();
    await signInAs(tutor, world.tutor, world.codeA.id);
    meanwhile(() => retire(tutor, world.kid.id));

    expect(await outcome(await retire(phone, world.kid.id))).toBe('state_changed');
    expect(await retirementsOf(world.kid.id)).toHaveLength(1);
  });
});

describe('the retired Members', () => {
  it('come newest first, with their role and their Family', async () => {
    const { world, phone } = await administering();
    await seedMember(world.familyA.id, {
      name: 'Elsa',
      role: 'family_admin',
      retired: true,
      retiredAt: TEST_NOW + 1,
    });

    expect(await list(phone)).toMatchObject([
      {
        displayName: 'Elsa',
        role: 'family_admin',
        family: { id: world.familyA.id, name: 'Olivo Uno' },
        retiredAt: TEST_NOW + 1,
      },
      { id: world.retired.id, displayName: 'Retirada', role: 'member', retiredAt: TEST_NOW },
    ]);
  });

  it.each([
    ['the code is the one they knew', 0, null, 'active', false],
    ['it was annulled before', -10, -5, 'annulled', true],
    ['it was annulled at that instant', -10, 0, 'annulled', true],
    ['it was annulled later', -10, 5, 'annulled', true],
    ['it was replaced later', -10, 5, 'replaced', false],
    ['the first code came later', 5, null, 'active', true],
  ] as const)('tell whether what they knew still opens: %s', async (_, from, to, status, since) => {
    const { world, phone } = await administering();
    await update('family_codes', world.codeB.id, {
      created_at: TEST_NOW + from,
      ended_at: to === null ? null : TEST_NOW + to,
      status,
    });
    if (status === 'replaced') {
      await update('family_codes', (await seedFamilyCode(world.familyB.id, '1111111111')).id, {
        created_at: TEST_NOW + 5,
      });
    }
    expect(await list(phone)).toMatchObject([{ codeAnnulledSince: since }]);
  });
});

describe('reactivating a Member', () => {
  it('closes the period and gives them a temporary PIN, with their name and role', async () => {
    const { world, phone, pass } = await administering();
    const { id } = await seedMember(world.familyB.id, {
      name: 'Elsa',
      role: 'family_admin',
      retired: true,
      retiredAt: TEST_NOW - 10,
    });

    const response = await reactivate(phone, id);

    const { temporaryPin } = temporaryPinResponseSchema.parse(await response.json());
    const row = await rowById('members', id);
    expect(row).toMatchObject({
      display_name: 'Elsa',
      role: 'family_admin',
      status: 'active',
      pin_temporary: 1,
      pin_failed_count: 0,
    });
    expect(row?.pin_hmac).toBe(await expectedPinHmac(id, String(row?.pin_salt), temporaryPin));
    expect(await retirementsOf(id)).toMatchObject([
      { retired_at: TEST_NOW - 10, reactivated_at: TEST_NOW },
    ]);
    expect((await rowById('families', world.familyB.id))?.version).toBe(2);
    await expectEvents({
      type: 'member_reactivated',
      memberId: id,
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
    expect(await outcome(await reactivate(phone, id))).toBe('state_changed');
  });

  it('never ends a period before it started', async () => {
    const { world, phone } = await administering();
    await update('member_retirements', String((await retirementsOf(world.retired.id))[0]?.id), {
      retired_at: TEST_NOW + 50,
    });
    expect(await outcome(await reactivate(phone, world.retired.id))).toBe('ok');
    expect(await retirementsOf(world.retired.id)).toMatchObject([
      { reactivated_at: TEST_NOW + 50 },
    ]);
  });

  it('takes another name when theirs is taken, and says first that the Family is full', async () => {
    const { world, phone } = await administering();
    await seedMember(world.familyB.id, { name: 'retirada' });
    expect(await outcome(await reactivate(phone, world.retired.id))).toBe('name_taken');
    await fillFamily(world.familyB.id);
    expect(await outcome(await reactivate(phone, world.retired.id))).toBe('family_full');
    expect(await rows('security_events')).toEqual([]);

    await update('members', world.other.id, { status: 'retired', pin_salt: null, pin_hmac: null });
    const renamed = await reactivate(phone, world.retired.id, { displayName: ' Rita ' });
    expect(await outcome(renamed)).toBe('ok');
    expect(await rowById('members', world.retired.id)).toMatchObject({
      display_name: 'Rita',
      display_name_key: 'rita',
    });
  });

  it('gives the last place to one of two', async () => {
    const { world, phone, meanwhile } = await interrupted();
    const second = await seedMember(world.familyB.id, { name: 'Elsa', retired: true });
    await fillFamily(world.familyB.id, 11);
    const other = newBrowser();
    await signInAs(other, world.admin, world.codeA.id);
    meanwhile(() => reactivate(other, second.id));

    expect(await outcome(await reactivate(phone, world.retired.id))).toBe('family_full');
    const active = (await membersOf(world.familyB.id)).filter(({ status }) => status === 'active');
    expect(active).toHaveLength(12);
    expect(await retirementsOf(world.retired.id)).toMatchObject([{ reactivated_at: null }]);
  });
});
