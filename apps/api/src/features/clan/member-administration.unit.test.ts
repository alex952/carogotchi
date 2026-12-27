import { addMemberResponseSchema, temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Browser, newBrowser } from '../../../test/support/browser';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import {
  expectEvents,
  fillFamily,
  membersOf,
  seedRoles,
  sessionsOf,
  signInAs,
} from '../../../test/support/families';
import {
  everyStoredValue,
  expectedPinHmac,
  rowById,
  rows,
  update,
} from '../../../test/support/inspect';
import { outcome } from '../../../test/support/pin-session';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { login, OTHER_PIN, PIN, withPass } from '../../../test/support/world';

beforeEach(resetDatabase);

/** The family admin of the first Family, signed in. */
async function administering(options: Parameters<typeof newBrowser>[0] = {}) {
  const world = await seedRoles();
  const phone = newBrowser(options);
  const { pass } = await signInAs(phone, world.tutor, world.codeA.id);
  return { world, phone, pass };
}

/** Runs between the read of the command and its batch. */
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

const add = (browser: Browser, familyId: string, displayName = 'Peque') =>
  browser.post(`/api/families/${familyId}/members`, { displayName, avatarId: 'avatar-4' });
const rename = (browser: Browser, id: string, displayName: string) =>
  browser.post(`/api/members/${id}/rename`, { displayName });
const reset = (browser: Browser, id: string) => browser.post(`/api/members/${id}/reset-pin`);

describe('adding a Member', () => {
  it('gives them a temporary PIN that only the answer tells', async () => {
    const { world, phone, pass } = await administering();
    const { text } = captureConsole();

    const response = await add(phone, world.familyA.id, ' Peque ');

    expect(response.status).toBe(201);
    const { member, temporaryPin } = addMemberResponseSchema.parse(await response.json());
    expect(member).toMatchObject({ displayName: 'Peque', avatarId: 'avatar-4', role: 'member' });
    const row = await rowById('members', member.id);
    expect(row).toMatchObject({ family_id: world.familyA.id, status: 'active', pin_temporary: 1 });
    expect(row?.pin_hmac).toBe(
      await expectedPinHmac(member.id, String(row?.pin_salt), temporaryPin),
    );
    expect((await rowById('families', world.familyA.id))?.version).toBe(2);
    expect(await sessionsOf(member.id)).toEqual([]);
    await expectEvents({
      type: 'member_added',
      memberId: member.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
    });
    expect(await everyStoredValue()).not.toContain(temporaryPin);
    expect(text()).not.toContain('Peque');
    vi.restoreAllMocks();
  });

  it('is refused with the Family full, before the name counts', async () => {
    const { world, phone } = await administering();
    expect(await outcome(await add(phone, world.familyA.id, 'BRUNO'))).toBe('name_taken');
    await fillFamily(world.familyA.id);
    expect(await outcome(await add(phone, world.familyA.id, 'Bruno'))).toBe('family_full');
    expect(await rows('security_events')).toEqual([]);
  });

  it('does not take a place or a name that went in between', async () => {
    const place = await interrupted();
    place.meanwhile(() => fillFamily(place.world.familyA.id));
    expect(await outcome(await add(place.phone, place.world.familyA.id))).toBe('family_full');
    expect(await membersOf(place.world.familyA.id)).toHaveLength(12);

    await resetDatabase();
    const name = await interrupted();
    name.meanwhile(() => seedMember(name.world.familyA.id, { name: 'Peque' }));
    expect(await outcome(await add(name.phone, name.world.familyA.id))).toBe('name_taken');
  });
});

describe('renaming a Member', () => {
  it('keeps their sessions, and their own name is not taken', async () => {
    const { world, phone, pass } = await administering();
    await signInAs(newBrowser(), world.kid, world.codeA.id);

    for (const name of ['Leo', 'LEO']) {
      const response = await rename(phone, world.kid.id, name);
      expect(await response.json()).toEqual({
        id: world.kid.id,
        displayName: name,
        avatarId: 'avatar-1',
        role: 'member',
      });
    }

    expect(await rowById('members', world.kid.id)).toMatchObject({
      display_name: 'LEO',
      display_name_key: 'leo',
      version: 3,
    });
    expect(await sessionsOf(world.kid.id)).toHaveLength(1);
    const event = {
      type: 'member_renamed',
      memberId: world.kid.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
    };
    await expectEvents(event, event);
  });

  it('cannot take a name, also when somebody takes it in between', async () => {
    const { world, phone, meanwhile } = await interrupted();
    expect(await outcome(await rename(phone, world.kid.id, 'alba'))).toBe('name_taken');
    meanwhile(() => seedMember(world.familyA.id, { name: 'Leo' }));
    expect(await outcome(await rename(phone, world.kid.id, 'Leo'))).toBe('name_taken');
    expect(await rowById('members', world.kid.id)).toMatchObject({ display_name: 'Bruno' });
  });
});

describe('resetting a PIN', () => {
  it('lifts the block, closes their sessions and lets them choose another', async () => {
    const { world, phone, pass } = await administering();
    await update('members', world.kid.id, { pin_failed_count: 10, pin_locked_until: 1 });
    await signInAs(newBrowser(), world.kid, world.codeA.id);

    const response = await reset(phone, world.kid.id);

    const { temporaryPin } = temporaryPinResponseSchema.parse(await response.json());
    expect(await rowById('members', world.kid.id)).toMatchObject({
      pin_temporary: 1,
      pin_failed_count: 0,
      pin_locked_until: null,
    });
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await sessionsOf(world.tutor.id)).toHaveLength(1);
    await expectEvents({
      type: 'member_pin_reset',
      memberId: world.kid.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
    });

    const kid = newBrowser();
    await withPass(kid, world.familyA.id, world.codeA.id);
    const me = await login(kid, world.kid.id, temporaryPin);
    expect(await me.json()).toMatchObject({ mustChoosePin: true });
    expect(await outcome(await kid.post('/api/me/pin/choose', { newPin: OTHER_PIN }))).toBe('ok');
  });

  it('stands when the Member changes their PIN in between', async () => {
    const { world, phone, meanwhile } = await interrupted();
    const kid = newBrowser();
    await signInAs(kid, world.kid, world.codeA.id);
    meanwhile(() => kid.post('/api/me/pin/change', { currentPin: PIN, newPin: OTHER_PIN }));

    const response = await reset(phone, world.kid.id);

    const { temporaryPin } = temporaryPinResponseSchema.parse(await response.json());
    const row = await rowById('members', world.kid.id);
    expect(row?.pin_hmac).toBe(
      await expectedPinHmac(world.kid.id, String(row?.pin_salt), temporaryPin),
    );
    expect(await sessionsOf(world.kid.id)).toEqual([]);
  });
});

describe('what changes while a family admin acts', () => {
  const commands = [
    ['rename', (browser: Browser, id: string) => rename(browser, id, 'Leo')],
    ['reset', reset],
  ] as const;

  it.each(commands)('%s: a Member who is named family admin is out of reach', async (_, run) => {
    const { world, phone, meanwhile } = await interrupted();
    meanwhile(() => update('members', world.kid.id, { role: 'family_admin', version: 2 }));
    expect(await outcome(await run(phone, world.kid.id))).toBe('forbidden');
    expect(await rows('security_events')).toEqual([]);
  });

  it.each([
    ...commands,
    [
      'add',
      async (browser: Browser, _: string, familyId: string) => add(browser, familyId),
    ] as const,
  ])('%s: nothing changes if they lose their role', async (_, run) => {
    const { world, phone, meanwhile } = await interrupted();
    const before = await membersOf(world.familyA.id);
    meanwhile(() => update('members', world.tutor.id, { role: 'member' }));
    expect(await outcome(await run(phone, world.kid.id, world.familyA.id))).toBe('forbidden');
    const after = await membersOf(world.familyA.id);
    expect(after.filter(({ id }) => id !== world.tutor.id)).toEqual(
      before.filter(({ id }) => id !== world.tutor.id),
    );
    expect(await rows('security_events')).toEqual([]);
  });
});
