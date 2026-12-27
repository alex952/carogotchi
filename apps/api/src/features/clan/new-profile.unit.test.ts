import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, DEVICE, newBrowser, SESSION } from '../../../test/support/browser';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import {
  expectEvents,
  fillFamily,
  historyOf,
  membersOf,
  sessionsOf,
  signInAs,
} from '../../../test/support/families';
import { expectedPinHmac, rowById, rows, snapshot, update } from '../../../test/support/inspect';
import { clockOf, MINUTE, outcome, seedEntry } from '../../../test/support/pin-session';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { CODE_A, CODE_B, login, PIN, seedWorld, withPass } from '../../../test/support/world';

beforeEach(resetDatabase);

const NEW = { displayName: ' Dora ', avatarId: 'avatar-2', pin: PIN };
const create = (browser: Browser, over: object = {}) =>
  browser.post('/api/profiles', { ...NEW, ...over });

async function atProfiles(options: Parameters<typeof newBrowser>[0] = {}) {
  const world = await seedWorld();
  const phone = newBrowser(options);
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  return { world, phone, pass };
}

describe('«Soy nuevo»', () => {
  it('creates a Member of the Family of the pass and signs them in', async () => {
    const { world, phone, pass } = await atProfiles();

    const response = await create(phone);

    expect(response.status).toBe(201);
    const me = await response.json<{ id: string }>();
    expect(me).toEqual({
      id: expect.any(String),
      displayName: 'Dora',
      avatarId: 'avatar-2',
      role: 'member',
      family: { id: world.familyA.id, name: world.familyA.name },
      clanName: world.clan.name,
      mustChoosePin: false,
    });
    const row = await rowById('members', me.id);
    expect(row).toMatchObject({
      family_id: world.familyA.id,
      display_name_key: 'dora',
      status: 'active',
      pin_temporary: 0,
      created_at: TEST_NOW,
    });
    expect(row?.pin_hmac).toBe(await expectedPinHmac(me.id, String(row?.pin_salt), PIN));
    expect((await rowById('families', world.familyA.id))?.version).toBe(2);
    expect(await historyOf(pass.id)).toMatchObject([
      { member_id: me.id, last_entered_at: TEST_NOW },
    ]);
    await expectEvents({
      type: 'member_joined',
      memberId: me.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
    });
    expect(await (await phone.get('/api/me')).json()).toEqual(me);
  });

  it('closes the session that the browser had', async () => {
    const world = await seedWorld();
    const tablet = newBrowser();
    await signInAs(tablet, world.kid, world.codeA.id);

    expect((await create(tablet)).status).toBe(201);

    expect(await sessionsOf(world.kid.id)).toEqual([]);
    expect(await rows('sessions')).toHaveLength(1);
  });

  it.each([
    ['pin_too_weak', { pin: '1234', displayName: 'Bruno' }],
    ['name_taken', { displayName: 'BRUNO' }],
    ['validation_failed', { displayName: 'Dora!' }],
  ])('answers %s and saves nothing', async (code, over) => {
    const { phone } = await atProfiles();
    const { members, families, sessions } = await snapshot();

    expect(await outcome(await create(phone, over))).toBe(code);

    expect(await snapshot()).toMatchObject({ members, families, sessions, security_events: [] });
  });

  it('says that the Family is full before saying that the name is taken', async () => {
    const { world, phone } = await atProfiles();
    await fillFamily(world.familyA.id);

    expect(await outcome(await create(phone, { displayName: 'Bruno' }))).toBe('family_full');
  });

  it('takes the name of a retired Member and of another Family', async () => {
    const { world, phone } = await atProfiles();
    await seedMember(world.familyA.id, { name: 'Dora', retired: true });

    expect(await outcome(await create(phone))).toBe('ok');
    clockOf(phone).advance(1);
    expect(await outcome(await create(phone, { displayName: 'Clara' }))).toBe('ok');
  });

  it('gives the last place to one of two', async () => {
    const { world, phone } = await atProfiles();
    await fillFamily(world.familyA.id, 11);
    const other = new Browser(phone.app);
    await withPass(other, world.familyA.id, world.codeA.id);

    const answers = await Promise.all([create(phone), create(other, { displayName: 'Elio' })]);

    expect((await Promise.all(answers.map(outcome))).sort()).toEqual(['family_full', 'ok']);
    expect(await membersOf(world.familyA.id)).toHaveLength(12);
    expect((await rowById('families', world.familyA.id))?.version).toBe(2);
  });

  it.each([
    ['name_taken', 'the name', (familyId: string) => seedMember(familyId, { name: 'Dora' })],
    ['family_full', 'the last place', (familyId: string) => fillFamily(familyId)],
  ] as const)('answers %s when somebody takes %s in between', async (code, _what, take) => {
    let familyId = '';
    const { store, guardedBatches } = hookedStore({ before: () => take(familyId) });
    const { world, phone } = await atProfiles({ store });
    familyId = world.familyA.id;

    expect(await outcome(await create(phone))).toBe(code);

    expect(guardedBatches()).toBe(1);
    expect(await rows('sessions')).toEqual([]);
  });

  it('is unauthenticated when the pass is annulled in between', async () => {
    let passId = '';
    const { store } = hookedStore({
      before: () => update('device_passes', passId, { status: 'annulled', ended_at: TEST_NOW }),
    });
    const { world, phone, pass } = await atProfiles({ store });
    passId = pass.id;

    expect(await outcome(await create(phone))).toBe('unauthenticated');

    expect(await membersOf(world.familyA.id)).toHaveLength(2);
  });
});

describe('«Otra familia»', () => {
  it('closes the session and ends the pass, which stays without giving access', async () => {
    const world = await seedWorld();
    const tablet = newBrowser();
    const { pass } = await signInAs(tablet, world.kid, world.codeA.id);

    const response = await tablet.post('/api/device-pass/release');

    expect(await response.json()).toEqual({});
    expect(response.headers.getSetCookie()).toEqual([
      '__Host-session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict',
    ]);
    expect(tablet.jar.get(DEVICE)).toBe(pass.token);
    expect(await rows('sessions')).toEqual([]);
    const released = { status: 'released', ended_at: TEST_NOW };
    expect(await rowById('device_passes', pass.id)).toMatchObject(released);
    for (const answer of [
      await tablet.get('/api/profiles'),
      await create(tablet),
      await login(tablet, world.kid.id, PIN),
    ]) {
      expect(await outcome(answer)).toBe('unauthenticated');
    }

    clockOf(tablet).advance(MINUTE);
    const before = await snapshot();
    expect((await tablet.post('/api/device-pass/release')).status).toBe(200);
    expect((await newBrowser().post('/api/device-pass/release')).status).toBe(200);
    expect(await snapshot()).toEqual(before);
  });

  it.each(['released', 'annulled'] as const)(
    'a shared device goes on being one with the next code after its pass is %s',
    async (status) => {
      const { world, phone: tablet, pass } = await atProfiles();
      await seedEntry(pass.id, world.admin.id, TEST_NOW - 2000);
      await seedEntry(pass.id, world.kid.id, TEST_NOW - 1000);
      await update('device_passes', pass.id, { status, ended_at: TEST_NOW });

      expect((await tablet.post('/api/device-pass/redeem', { code: CODE_B })).status).toBe(200);
      expect((await login(tablet, world.other.id, PIN)).status).toBe(200);

      clockOf(tablet).advance(30 * MINUTE);
      expect(await outcome(await tablet.get('/api/me'))).toBe('unauthenticated');
      expect((await rowById('device_passes', pass.id))?.status).toBe(status);
    },
  );

  it('a device without a pass starts without history', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await phone.post('/api/device-pass/redeem', { code: CODE_A });
    expect(phone.jar.get(SESSION)).toBeUndefined();
    await login(phone, world.kid.id, PIN);

    clockOf(phone).advance(31 * MINUTE);
    expect(await outcome(await phone.get('/api/me'))).toBe('ok');
  });
});
