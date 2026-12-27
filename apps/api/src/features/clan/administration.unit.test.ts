import {
  adminFamiliesResponseSchema,
  createFamilyResponseSchema,
  familyMembersResponseSchema,
  issueFamilyCodeResponseSchema,
} from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser, newBrowser } from '../../../test/support/browser';
import { TEST_NOW } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import {
  codesOf,
  expectEvents,
  passesOf,
  seedRoles,
  sessionsOf,
  signInAs,
} from '../../../test/support/families';
import { everyStoredValue, onlyRow, rowById, rows, update } from '../../../test/support/inspect';
import { outcome, securityEvents } from '../../../test/support/pin-session';
import { seedDevicePass, seedFamily, seedSession } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import {
  CODE_B,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  withPass,
} from '../../../test/support/world';

beforeEach(resetDatabase);

async function administering(options: Parameters<typeof newBrowser>[0] = {}) {
  const world = await seedRoles();
  const phone = newBrowser(options);
  const { pass, session } = await signInAs(phone, world.admin, world.codeA.id);
  return { world, phone, pass, session };
}

const redeem = (code: string) => newBrowser().post('/api/device-pass/redeem', { code });
const act = (browser: Browser, id: string, what: 'code/issue' | 'code/annul' | 'sessions/close') =>
  browser.post(`/api/families/${id}/${what}`);
const setRole = (browser: Browser, id: string, role: string) =>
  browser.post(`/api/members/${id}/role`, { role });

describe('the lists', () => {
  it('come by name, with active Members only and never a code', async () => {
    const { world, phone } = await administering();
    await update('family_codes', world.codeB.id, { status: 'annulled', ended_at: TEST_NOW });

    const families = await phone.get('/api/admin/families');
    expect(adminFamiliesResponseSchema.parse(await families.json()).families).toEqual([
      { id: world.familyB.id, name: 'Olivo Dos', hasActiveCode: false, activeMemberCount: 2 },
      { id: world.familyA.id, name: 'Olivo Uno', hasActiveCode: true, activeMemberCount: 3 },
    ]);
    const members = await phone.get(`/api/families/${world.familyB.id}/members`);
    expect(familyMembersResponseSchema.parse(await members.json()).members).toEqual([
      { id: world.other.id, displayName: 'Clara', avatarId: 'avatar-1', role: 'member' },
      { id: world.otherTutor.id, displayName: 'Tutor', avatarId: 'avatar-1', role: 'family_admin' },
    ]);
  });
});

describe('the name of the Clan', () => {
  it('changes for `Me` and records an event, also with the same name', async () => {
    const { phone, pass } = await administering();

    for (const sent of [' Los  Pinos ', 'Los Pinos']) {
      const response = await phone.post('/api/clan/rename', { clanName: sent });
      expect(await response.json()).toEqual({ clanName: 'Los Pinos' });
    }

    expect(await (await phone.get('/api/me')).json()).toMatchObject({ clanName: 'Los Pinos' });
    expect((await onlyRow('clans')).version).toBe(3);
    const event = { type: 'clan_renamed', devicePassId: pass.id };
    await expectEvents(event, event);
  });
});

describe('a new Family', () => {
  it('has a code that works, stored only as its hash', async () => {
    const { phone, pass } = await administering();
    const { text } = captureConsole();

    const response = await phone.post('/api/families', { name: 'Olivo  Tres' });

    expect(response.status).toBe(201);
    const { family, familyCode } = createFamilyResponseSchema.parse(await response.json());
    expect(family.name).toBe('Olivo Tres');
    await expectEvents({ type: 'family_created', familyId: family.id, devicePassId: pass.id });
    expect(await outcome(await redeem(familyCode))).toBe('ok');
    const bare = familyCode.replace('-', '');
    for (const secret of [familyCode, bare]) {
      expect(await everyStoredValue()).not.toContain(secret);
      expect(text()).not.toContain(secret);
    }
    vi.restoreAllMocks();
  });

  it('cannot take a name, also when somebody takes it in between', async () => {
    let clanId = '';
    const { store } = hookedStore({ before: () => seedFamily(clanId, 'Olivo Tres') });
    const { world, phone } = await administering({ store });
    clanId = world.clan.id;

    expect(await outcome(await phone.post('/api/families', { name: 'OLIVO DOS' }))).toBe(
      'name_taken',
    );
    expect(await outcome(await phone.post('/api/families', { name: 'olivo tres' }))).toBe(
      'name_taken',
    );
    expect(await rows('security_events')).toEqual([]);
    expect(await rows('family_codes')).toHaveLength(2);
  });
});

describe('the code of a Family', () => {
  it('is replaced without ending the passes', async () => {
    const { world, phone, pass } = await administering();
    const granted = await seedDevicePass(world.familyB.id, world.codeB.id);

    const response = await act(phone, world.familyB.id, 'code/issue');

    const { familyCode } = issueFamilyCodeResponseSchema.parse(await response.json());
    expect((await codesOf(world.familyB.id)).map(({ status }) => status).sort()).toEqual([
      'active',
      'replaced',
    ]);
    expect((await rowById('device_passes', granted.id))?.status).toBe('active');
    expect((await rowById('families', world.familyB.id))?.version).toBe(2);
    expect(await outcome(await redeem(CODE_B))).toBe('family_code_invalid');
    expect(await outcome(await redeem(familyCode))).toBe('ok');
    await expectEvents({
      type: 'family_code_issued',
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
  });

  it('of two issued at once, both are answered and the last one works', async () => {
    const { world, phone } = await administering();

    const answers = await Promise.all([1, 2].map(() => act(phone, world.familyB.id, 'code/issue')));

    expect(await Promise.all(answers.map(outcome))).toEqual(['ok', 'ok']);
    const codes = await codesOf(world.familyB.id);
    expect(codes.filter(({ status }) => status === 'active')).toHaveLength(1);
    expect(codes).toHaveLength(3);
  });

  it('is annulled with every pass of that Family, and closes no session', async () => {
    const { world, phone, pass } = await administering();
    const active = await seedDevicePass(world.familyB.id, world.codeB.id);
    const released = await seedDevicePass(world.familyB.id, world.codeB.id, 'released');
    await seedSession(world.other.id, active.id);

    expect(await outcome(await act(phone, world.familyB.id, 'code/annul'))).toBe('ok');

    for (const { id } of [active, released]) {
      expect((await rowById('device_passes', id))?.status).toBe('annulled');
    }
    expect((await passesOf(world.familyA.id)).map(({ status }) => status)).toEqual(['active']);
    expect(await sessionsOf(world.other.id)).toHaveLength(1);
    expect(await outcome(await redeem(CODE_B))).toBe('family_code_invalid');
    await expectEvents({
      type: 'family_code_annulled',
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });

    expect(await outcome(await act(phone, world.familyB.id, 'code/annul'))).toBe('state_changed');
    expect(await outcome(await act(phone, world.familyB.id, 'code/issue'))).toBe('ok');
  });

  it('two annulments at once end one', async () => {
    const { world, phone } = await administering();

    const answers = await Promise.all([1, 2].map(() => act(phone, world.familyB.id, 'code/annul')));

    expect((await Promise.all(answers.map(outcome))).sort()).toEqual(['ok', 'state_changed']);
    expect(await securityEvents()).toHaveLength(1);
  });

  it('the clan admin annuls that of their own Family and goes on, from a pass that has ended', async () => {
    const { world, phone, pass } = await administering();

    await act(phone, world.familyA.id, 'code/annul');
    expect(await outcome(await act(phone, world.familyA.id, 'code/issue'))).toBe('ok');

    expect((await securityEvents()).map((event) => event.device_pass_id)).toEqual([
      pass.id,
      pass.id,
    ]);
  });
});

describe('the sessions of a Family', () => {
  it('end for its Members only', async () => {
    const { world, phone, pass } = await administering();
    const other = await seedDevicePass(world.familyB.id, world.codeB.id);
    await seedSession(world.other.id, other.id);

    expect(await outcome(await act(phone, world.familyB.id, 'sessions/close'))).toBe('ok');

    expect(await sessionsOf(world.other.id)).toEqual([]);
    expect(await outcome(await phone.get('/api/me'))).toBe('ok');
    await expectEvents({
      type: 'family_sessions_closed',
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
  });

  it('include that of the clan admin in their own Family', async () => {
    const { world, phone } = await administering();

    expect(await outcome(await act(phone, world.familyA.id, 'sessions/close'))).toBe('ok');

    expect(await outcome(await phone.get('/api/me'))).toBe('unauthenticated');
  });
});

describe('who administers a Family', () => {
  it('changes with all the sessions of that Member', async () => {
    const { world, phone, pass } = await administering();
    const theirs = new Browser(phone.app);
    await signInAs(theirs, world.other, world.codeB.id);

    const response = await setRole(phone, world.other.id, 'family_admin');

    expect(await response.json()).toEqual({
      id: world.other.id,
      displayName: 'Clara',
      avatarId: 'avatar-1',
      role: 'family_admin',
    });
    expect(await outcome(await theirs.get('/api/me'))).toBe('unauthenticated');
    expect(await outcome(await login(theirs, world.other.id, PIN))).toBe('ok');
    expect(await outcome(await setRole(phone, world.other.id, 'family_admin'))).toBe(
      'state_changed',
    );
    expect(await sessionsOf(world.other.id)).toHaveLength(1);
    await expectEvents({
      type: 'member_role_changed',
      memberId: world.other.id,
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
  });

  it('is judged again when the Member is retired in between', async () => {
    let other = '';
    const { store } = hookedStore({
      before: () =>
        update('members', other, {
          status: 'retired',
          pin_hmac: null,
          pin_salt: null,
          version: 2,
        }),
    });
    const { world, phone } = await administering({ store });
    other = world.other.id;

    expect(await outcome(await setRole(phone, other, 'family_admin'))).toBe('not_found');
    expect((await rowById('members', other))?.role).toBe('member');
  });
});

it('a command whose administrator is no longer one commits nothing', async () => {
  let admin = '';
  const { store } = hookedStore({ before: () => update('members', admin, { role: 'member' }) });
  const { world, phone } = await administering({ store });
  admin = world.admin.id;

  expect(await outcome(await act(phone, world.familyB.id, 'sessions/close'))).toBe('forbidden');

  expect(await rows('security_events')).toEqual([]);
});

it('a rescue with a code records both, without a pass (E01-REQ-146)', async () => {
  const world = await seedRoles();

  await resetClanAdmin(newBrowser(), { issueFamilyCode: true });

  await expectEvents(
    { type: 'clan_admin_pin_reset', memberId: world.admin.id, familyId: world.familyA.id },
    { type: 'family_code_issued', familyId: world.familyA.id },
  );
});

it('an old PIN is asked for, and writing it lets the action go on', async () => {
  const world = await seedRoles();
  const phone = newBrowser();
  await withPass(phone, world.familyA.id, world.codeA.id);
  await signInAs(phone, world.admin, world.codeA.id, 'stale');
  const create = () => phone.post('/api/families', { name: 'Olivo Tres' });

  expect(await outcome(await create())).toBe('pin_required');
  expect(await outcome(await phone.post('/api/me/pin/verify', { pin: OTHER_PIN }))).toBe(
    'pin_incorrect',
  );
  expect(await outcome(await create())).toBe('pin_required');
  await phone.post('/api/me/pin/verify', { pin: PIN });
  expect(await outcome(await create())).toBe('ok');
});
