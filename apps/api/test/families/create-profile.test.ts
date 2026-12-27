/** «Soy nuevo»: `POST /api/profiles` (E01-REQ-47 to 52, 56 and 131). */
import { meSchema, profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Browser,
  cookie,
  cookieAttributes,
  DEVICE,
  DEVICE_MAX_AGE,
  newBrowser,
  SESSION,
  SESSION_MAX_AGE,
  setCookies,
} from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import {
  createProfile,
  expectCode,
  expectedMe,
  expectInvalid,
  expectStoredPin,
  memberNamed,
  NEW_PROFILE,
  phoneWithPass,
  rawMe,
  signedInAs,
} from '../support/entry-and-me';
import { testEnv } from '../support/env';
import {
  expectEvents,
  fillFamily,
  MAX_ACTIVE_MEMBERS,
  membersOf,
  sessionsOf,
} from '../support/families';
import {
  everyStoredValue,
  rowById,
  rows,
  sha256,
  snapshot,
  snapshotExceptPassRenewal,
  snapshotExceptRenewal,
  update,
} from '../support/inspect';
import { devicePassMembers } from '../support/pin-session';
import { seedMember, seedSession } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { AN_UNKNOWN_ID, DAY, expectOk, login, seedWorld, withPass } from '../support/world';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

const familyVersion = async (id: string) => Number((await rowById('families', id))?.version);
const activeIn = async (familyId: string) =>
  (await membersOf(familyId)).filter(({ status }) => status === 'active');

describe('a new profile', () => {
  it('E01-REQ-47: answers 201 with exactly Me for a member of the Family of the pass', async () => {
    const { world, phone } = await phoneWithPass();

    const me = await rawMe(await createProfile(phone), 201);

    const stored = await memberNamed('Dora');
    expect(me).toEqual(
      expectedMe(world, { id: String(stored?.id), displayName: 'Dora', avatarId: 'avatar-3' }),
    );
    expect(await expectOk(await phone.get('/api/me'), meSchema)).toEqual(me);
  });

  it('E01-REQ-47, E01-REQ-52: stores the Family, the instant of joining, the role member and a PIN that is not temporary', async () => {
    const { world, phone } = await phoneWithPass();
    phone.app.clock.advance(3 * DAY);

    const me = await rawMe(await createProfile(phone), 201);

    expect(await rowById('members', me.id)).toMatchObject({
      family_id: world.familyA.id,
      display_name: 'Dora',
      display_name_key: 'dora',
      avatar_id: 'avatar-3',
      role: 'member',
      status: 'active',
      pin_temporary: 0,
      pin_failed_count: 0,
      pin_locked_until: null,
      created_at: TEST_NOW + 3 * DAY,
    });
    await expectStoredPin(me.id, NEW_PROFILE.pin);
    expect(await everyStoredValue()).not.toContain(NEW_PROFILE.pin);
  });

  it('E01-REQ-47: opens a session with a recent PIN, sends a new session cookie and renews the device cookie', async () => {
    const { phone, pass } = await phoneWithPass();

    const response = await createProfile(phone);

    const session = cookie(response, SESSION);
    expect(session.attributes).toEqual(cookieAttributes(SESSION_MAX_AGE));
    const device = cookie(response, DEVICE);
    expect(device.attributes).toEqual(cookieAttributes(DEVICE_MAX_AGE));
    expect(device.value).toBe(pass.token);
    const { id } = (await response.json()) as { id: string };
    const sessions = await sessionsOf(id);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({
      token_hash: await sha256(session.value),
      device_pass_id: pass.id,
      pin_verified_at: TEST_NOW,
      created_at: TEST_NOW,
      last_used_at: TEST_NOW,
    });
    expect(await devicePassMembers()).toEqual([
      { device_pass_id: pass.id, member_id: id, last_entered_at: TEST_NOW },
    ]);
  });

  it('E01-REQ-47: is listed among the profiles of its Family and can sign in with its PIN', async () => {
    const { world, phone } = await phoneWithPass();
    const me = await rawMe(await createProfile(phone), 201);

    const { profiles } = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);
    expect(profiles.map((p) => p.displayName)).toEqual(['Alba', 'Bruno', 'Dora']);

    const tablet = new Browser(phone.app);
    await withPass(tablet, world.familyA.id, world.codeA.id);
    expect((await login(tablet, me.id, NEW_PROFILE.pin)).status).toBe(200);
  });

  it('E01-REQ-56: closes the session that the browser had, and every other one of the same pass', async () => {
    const { world, phone, pass, session, member } = await signedInAs('kid');
    const forgotten = await seedSession(world.admin.id, pass.id);
    const tablet = await seedSession(
      member.id,
      (await withPass(newBrowser(), world.familyA.id, world.codeA.id)).id,
    );

    const me = await rawMe(await createProfile(phone), 201);

    expect(await rowById('sessions', session.id)).toBeUndefined();
    expect(await rowById('sessions', forgotten.id)).toBeUndefined();
    expect(await rowById('sessions', tablet.id), 'another device keeps its own').toBeDefined();
    expect((await rows('sessions')).filter((s) => s.device_pass_id === pass.id)).toHaveLength(1);
    expect((await expectOk(await phone.get('/api/me'), meSchema)).id).toBe(me.id);
  });

  it('E01-REQ-47, E01-REQ-48: joins the Family of the pass, whatever session the browser holds', async () => {
    const { world, phone, session } = await signedInAs('kid');
    await withPass(phone, world.familyB.id, world.codeB.id);

    const me = await rawMe(await createProfile(phone), 201);

    expect(me.family).toEqual({ id: world.familyB.id, name: world.familyB.name });
    expect((await rowById('members', me.id))?.family_id).toBe(world.familyB.id);
    expect(await rowById('sessions', session.id)).toBeUndefined();
  });

  it('E01-REQ-47: records member_joined with ids only', async () => {
    const { world, phone, pass } = await phoneWithPass();

    const me = await rawMe(await createProfile(phone), 201);

    await expectEvents({
      type: 'member_joined',
      memberId: me.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
    });
  });

  it('E01-REQ-52, E01-REQ-131: a profile whose batch cannot be saved leaves no Member, session or version', async () => {
    const { phone } = await phoneWithPass();
    const before = await snapshotExceptPassRenewal();
    captureConsole();
    await testEnv.DB.prepare(
      "CREATE TRIGGER refuse_events BEFORE INSERT ON security_events BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
    ).run();
    try {
      await expectCode(await createProfile(phone), 500, 'internal');
    } finally {
      await testEnv.DB.prepare('DROP TRIGGER refuse_events').run();
    }

    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it('E01-REQ-47: no name, PIN or token reaches the console, when it succeeds or is refused', async () => {
    const output = captureConsole();
    const { phone } = await phoneWithPass();
    const body = { displayName: 'Zafiro', avatarId: 'avatar-3', pin: '8305' };

    const created = await createProfile(phone, body);
    await createProfile(phone, body);
    await createProfile(phone, { ...body, pin: '1234' });

    expect(created.status).toBe(201);
    for (const secret of ['Zafiro', '8305', cookie(created, SESSION).value]) {
      expect(output.text()).not.toContain(secret);
    }
  });

  it('E01-REQ-47: is not held back by the limit per IP address', async () => {
    const { phone } = await phoneWithPass();
    phone.app.limiter.allow = false;

    expect((await createProfile(phone)).status).toBe(201);
    expect(phone.app.limiter.keys).toEqual([]);
  });
});

describe('without a valid pass (E01-REQ-48)', () => {
  async function expectRefused(browser: Browser, before: Awaited<ReturnType<typeof snapshot>>) {
    const response = await createProfile(browser);
    expect(setCookies(response)).toEqual([]);
    await expectCode(response, 401, 'unauthenticated');
    expect(await snapshot()).toEqual(before);
  }

  it('E01-REQ-48: a browser without a pass, or with an unknown token', async () => {
    await seedWorld();
    const before = await snapshot();

    await expectRefused(newBrowser(), before);
    await expectRefused(new Browser(newBrowser().app, { [DEVICE]: 'A'.repeat(43) }), before);
  });

  it.each(['released', 'annulled'])('E01-REQ-48, E01-REQ-150: a %s pass', async (status) => {
    const { phone, pass } = await phoneWithPass();
    await update('device_passes', pass.id, { status, ended_at: TEST_NOW });

    await expectRefused(phone, await snapshot());
  });

  it('E01-REQ-48: a pass unused for 180 days, and not one millisecond before', async () => {
    const { phone } = await phoneWithPass();
    phone.app.clock.advance(180 * DAY);
    await expectRefused(phone, await snapshot());

    await resetDatabase();
    const fresh = await phoneWithPass();
    fresh.phone.app.clock.advance(180 * DAY - 1);
    expect((await createProfile(fresh.phone)).status).toBe(201);
  });

  it('E01-REQ-48: a session is not a pass', async () => {
    const { phone } = await signedInAs('kid');
    phone.jar.delete(DEVICE);

    await expectRefused(phone, await snapshot());
  });

  it('E01-REQ-48: a pass annulled while the profile is being created wins', async () => {
    const { world, pass } = await phoneWithPass();
    const { store, guardedBatches } = hookedStore({
      before: () => update('device_passes', pass.id, { status: 'annulled', ended_at: TEST_NOW }),
    });
    const phone = newBrowser({ store });
    phone.jar.set(DEVICE, pass.token);

    const response = await createProfile(phone);

    expect(guardedBatches(), 'the creation commits with guards').toBeGreaterThan(0);
    await expectCode(response, 401, 'unauthenticated');
    expect(await activeIn(world.familyA.id)).toHaveLength(2);
    expect(await rows('sessions')).toEqual([]);
  });
});

describe('the name (E01-REQ-49)', () => {
  it.each([
    ['spaces around and doubled', '  Ana   de  Sol ', 'Ana de Sol'],
    ['a typographic apostrophe', 'D’Ana', "D'Ana"],
    ['a decomposed accent', 'Jose\u0301', 'José'],
    ['12 characters', 'Abcdefghijkl', 'Abcdefghijkl'],
    ['12 code points outside the BMP', '𝔸'.repeat(12), '𝔸'.repeat(12)],
    ['digits, a hyphen and a space', 'Ana-2 B', 'Ana-2 B'],
  ])('E01-REQ-49: stores and answers %s as normalised', async (_name, typed, stored) => {
    const { phone } = await phoneWithPass();

    const me = await rawMe(await createProfile(phone, { ...NEW_PROFILE, displayName: typed }), 201);

    expect(me.displayName).toBe(stored);
    expect(await rowById('members', me.id)).toMatchObject({
      display_name: stored,
      display_name_key: stored.toLowerCase(),
    });
  });

  it.each([
    ['an empty name', ''],
    ['only spaces', '   '],
    ['13 characters', 'Abcdefghijklm'],
    ['an emoji', 'Ana 🐣'],
    ['markup', '<b>Ana</b>'],
    ['an underscore', 'Ana_B'],
    ['a full stop', 'Ana.'],
    ['a tab inside', 'Ana\tB'],
    ['a line break inside', 'Ana\nB'],
    ['an invisible letter', 'Ana\u3164'],
    ['a direction control', 'Ana\u202E'],
    ['a number instead of text', 7],
  ])('E01-REQ-49: rejects %s and writes nothing', async (_name, displayName) => {
    const { phone } = await phoneWithPass();
    const before = await snapshot();

    await expectInvalid(await createProfile(phone, { ...NEW_PROFILE, displayName }), [
      'displayName',
    ]);

    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['avatar-0', { avatarId: 'avatar-0' }, ['avatarId']],
    ['avatar-9', { avatarId: 'avatar-9' }, ['avatarId']],
    ['no avatar', { avatarId: undefined }, ['avatarId']],
    ['no name', { displayName: undefined }, ['displayName']],
    ['no PIN', { pin: undefined }, ['pin']],
    ['a PIN of three digits', { pin: '830' }, ['pin']],
    ['a PIN of five digits', { pin: '83050' }, ['pin']],
    ['a PIN with letters', { pin: '83a5' }, ['pin']],
    ['a PIN as a number', { pin: 8305 }, ['pin']],
    ['a role', { role: 'family_admin' }, ['role']],
    ['a Family', { familyId: AN_UNKNOWN_ID }, ['familyId']],
  ])('E01-REQ-47, E01-REQ-49: rejects %s with validation_failed', async (_name, change, fields) => {
    const { phone } = await phoneWithPass();
    const before = await snapshot();

    await expectInvalid(await createProfile(phone, { ...NEW_PROFILE, ...change }), fields);

    expect(await snapshot()).toEqual(before);
  });

  it.each(['avatar-1', 'avatar-8'])('E01-REQ-47: accepts %s', async (avatarId) => {
    const { phone } = await phoneWithPass();

    const me = await rawMe(await createProfile(phone, { ...NEW_PROFILE, avatarId }), 201);

    expect(me.avatarId).toBe(avatarId);
  });
});

describe('a weak PIN', () => {
  const ALL = Array.from({ length: 10_000 }, (_, n) => String(n).padStart(4, '0'));

  it('E01-REQ-47: every PIN that the shared rule calls weak is refused by the server, and nothing is written', async () => {
    const { phone } = await phoneWithPass();
    const weak = ALL.filter(isWeakPin);
    expect(weak).toEqual(expect.arrayContaining(['1111', '1234', '9012', '1987', '2580']));
    const before = await snapshotExceptPassRenewal();

    for (const pin of weak) {
      await expectCode(
        await createProfile(phone, { ...NEW_PROFILE, pin }),
        422,
        'pin_too_weak',
        pin,
      );
    }

    expect(await snapshotExceptPassRenewal()).toEqual(before);
  }, 60_000);

  it('E01-REQ-47: pin_too_weak comes before family_full and name_taken', async () => {
    const { world, phone } = await phoneWithPass();
    await fillFamily(world.familyA.id);

    await expectCode(
      await createProfile(phone, { ...NEW_PROFILE, displayName: 'Bruno', pin: '1234' }),
      422,
      'pin_too_weak',
    );
  });

  it('E01-REQ-48: without a pass, a weak PIN is unauthenticated', async () => {
    await seedWorld();

    await expectCode(
      await createProfile(newBrowser(), { ...NEW_PROFILE, pin: '1234' }),
      401,
      'unauthenticated',
    );
  });
});

describe('a name already in the Family (E01-REQ-50)', () => {
  it.each([
    ['the same', 'Bruno', 'Bruno'],
    ['other case', 'Bruno', 'bRUNO'],
    ['extra spaces', 'Ana Sol', '  ana   sol '],
    ['the other apostrophe', "D'Ana", 'D’Ana'],
    ['the other form of an accent', 'José', 'Jose\u0301'],
  ])('E01-REQ-50: %s answers name_taken and saves nothing', async (_name, existing, typed) => {
    const { world, phone } = await phoneWithPass();
    if (existing !== 'Bruno') await seedMember(world.familyA.id, { name: existing });
    const before = await snapshotExceptPassRenewal();

    const response = await createProfile(phone, { ...NEW_PROFILE, displayName: typed });

    expect(setCookies(response).filter((c) => c.name === SESSION)).toEqual([]);
    await expectCode(response, 409, 'name_taken');
    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it.each([
    ['without the accent', 'José', 'Jose'],
    ['with a modifier letter apostrophe (AD-28)', "D'Ana", 'D\u02BCAna'],
    ['with a Cyrillic letter (AD-28)', 'Ana', '\u0410na'],
  ])('E01-REQ-50: a name %s is another name', async (_name, existing, typed) => {
    const { world, phone } = await phoneWithPass();
    await seedMember(world.familyA.id, { name: existing });

    expect((await createProfile(phone, { ...NEW_PROFILE, displayName: typed })).status).toBe(201);
  });

  it('E01-REQ-50: the name of a Member of another Family, or of a retired one, is free', async () => {
    const { world, phone } = await phoneWithPass();
    await seedMember(world.familyA.id, { name: 'Elsa', retired: true });

    expect((await createProfile(phone, { ...NEW_PROFILE, displayName: 'Clara' })).status).toBe(201);
    expect((await createProfile(phone, { ...NEW_PROFILE, displayName: 'Elsa' })).status).toBe(201);
  });

  it('E01-REQ-50: asking again after an answer that was lost answers name_taken', async () => {
    const { phone } = await phoneWithPass();
    expect((await createProfile(phone)).status).toBe(201);

    await expectCode(await createProfile(phone), 409, 'name_taken');
  });

  it('E01-REQ-50: the same name taken while the profile is being created answers name_taken', async () => {
    const { world, pass } = await phoneWithPass();
    const { store } = hookedStore({
      before: () => seedMember(world.familyA.id, { name: 'dora' }),
    });
    const phone = newBrowser({ store });
    phone.jar.set(DEVICE, pass.token);

    await expectCode(await createProfile(phone), 409, 'name_taken');

    expect(await activeIn(world.familyA.id)).toHaveLength(3);
    expect(await rows('sessions')).toEqual([]);
    await expectEvents();
  });

  it('E01-REQ-50: two creations at once with one name: one profile and one name_taken', async () => {
    const { world, phone, pass } = await phoneWithPass();
    const other = new Browser(phone.app, { [DEVICE]: pass.token });

    const answers = await Promise.all([createProfile(phone), createProfile(other)]);

    expect(answers.map((a) => a.status).sort()).toEqual([201, 409]);
    await expectCode(answers.find((a) => a.status === 409) as Response, 409, 'name_taken');
    expect(await activeIn(world.familyA.id)).toHaveLength(3);
  });
});

describe('a full Family (E01-REQ-51, E01-REQ-131)', () => {
  it('E01-REQ-51: the twelfth active Member joins and the thirteenth gets family_full', async () => {
    const { world, phone } = await phoneWithPass();
    await seedMember(world.familyA.id, { name: 'Elsa', retired: true });
    await fillFamily(world.familyA.id, MAX_ACTIVE_MEMBERS - 1);

    expect((await createProfile(phone)).status).toBe(201);
    // The phone holds the session of the twelfth now, which step 7 renews with the pass.
    const before = await snapshotExceptRenewal();
    await expectCode(
      await createProfile(phone, { ...NEW_PROFILE, displayName: 'Fidel' }),
      409,
      'family_full',
    );

    expect(await snapshotExceptRenewal()).toEqual(before);
    expect(await activeIn(world.familyA.id)).toHaveLength(MAX_ACTIVE_MEMBERS);
  });

  it('E01-REQ-51: family_full comes before name_taken', async () => {
    const { world, phone } = await phoneWithPass();
    await fillFamily(world.familyA.id);

    await expectCode(
      await createProfile(phone, { ...NEW_PROFILE, displayName: 'Bruno' }),
      409,
      'family_full',
    );
  });

  it('E01-REQ-131: each profile raises the version of its Family by one, and of no other', async () => {
    const { world, phone } = await phoneWithPass();
    const [a, b] = [await familyVersion(world.familyA.id), await familyVersion(world.familyB.id)];

    await createProfile(phone);

    expect(await familyVersion(world.familyA.id)).toBe(a + 1);
    expect(await familyVersion(world.familyB.id)).toBe(b);
  });

  it('E01-REQ-131: a place taken between the read and the batch gives family_full', async () => {
    const { world, pass } = await phoneWithPass();
    await fillFamily(world.familyA.id, MAX_ACTIVE_MEMBERS - 1);
    const version = await familyVersion(world.familyA.id);
    const { store, guardedBatches } = hookedStore({
      before: () => seedMember(world.familyA.id, { name: 'Gala' }),
    });
    const phone = newBrowser({ store });
    phone.jar.set(DEVICE, pass.token);

    await expectCode(await createProfile(phone), 409, 'family_full');

    expect(guardedBatches()).toBeGreaterThan(0);
    expect(await activeIn(world.familyA.id)).toHaveLength(MAX_ACTIVE_MEMBERS);
    expect(await familyVersion(world.familyA.id)).toBe(version);
    expect(await rows('sessions')).toEqual([]);
    await expectEvents();
  });

  it.each([
    [1, 4],
    [3, 7],
  ])(
    'E01-REQ-51, E01-REQ-131: with %i places and %i creations at once, exactly that many succeed',
    async (places, asking) => {
      const { world, phone } = await phoneWithPass();
      await fillFamily(world.familyA.id, MAX_ACTIVE_MEMBERS - places);
      const version = await familyVersion(world.familyA.id);
      const phones = await Promise.all(
        Array.from({ length: asking }, async () => {
          const browser = new Browser(phone.app);
          await withPass(browser, world.familyA.id, world.codeA.id);
          return browser;
        }),
      );

      const answers = await Promise.all(
        phones.map((browser, i) =>
          createProfile(browser, { ...NEW_PROFILE, displayName: `Nuevo ${i}` }),
        ),
      );

      const refused = answers.filter((a) => a.status !== 201);
      expect(refused).toHaveLength(asking - places);
      for (const answer of refused) await expectCode(answer, 409, 'family_full');
      expect(await activeIn(world.familyA.id)).toHaveLength(MAX_ACTIVE_MEMBERS);
      expect(await familyVersion(world.familyA.id)).toBe(version + places);
      expect(await rows('sessions')).toHaveLength(places);
      expect(await rows('security_events')).toHaveLength(places);
    },
  );
});
