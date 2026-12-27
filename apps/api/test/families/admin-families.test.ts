/** Families and their codes (E01-REQ-42 to 46, 132, 133 and 166). */
import { adminFamiliesResponseSchema, emptySchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  annulCode,
  asClanAdmin,
  closeSessions,
  createdFamily,
  createFamily,
  issueCode,
  issuedCode,
  listFamilies,
  NEW_FAMILY,
  passOf,
  phoneOf,
  redeemStatus,
} from '../support/admin';
import { Browser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { createProfile, expectCode, expectInvalid, redeem } from '../support/entry-and-me';
import { codesOf, historyOf, passesOf, sessionsOf } from '../support/families';
import {
  everyStoredValue,
  expectedCodeHmac,
  rowById,
  rows,
  snapshot,
  snapshotExceptRenewal,
  update,
} from '../support/inspect';
import { MINUTE, seedEntry } from '../support/pin-session';
import {
  seedDevicePass,
  seedFamily,
  seedFamilyCode,
  seedMember,
  seedSession,
} from '../support/seed';
import { CODE_A, CODE_B, DAY, expectOk, login, PIN } from '../support/world';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

const familyVersion = async (id: string) => Number((await rowById('families', id))?.version);

const families = async (admin: Browser) =>
  (await expectOk(await listFamilies(admin), adminFamiliesResponseSchema)).families;

/** Neither the code nor its 10 characters alone are anywhere in D1. */
async function expectNotStored(code: string) {
  const stored = (await everyStoredValue()).join('\n').toUpperCase();
  expect(stored).not.toContain(code);
  expect(stored).not.toContain(code.replace('-', ''));
}

describe('creating a Family', () => {
  it('E01-REQ-42: answers 201 with the Family and its complete code, never cached', async () => {
    const { world, admin } = await asClanAdmin();

    const response = await createFamily(admin, NEW_FAMILY);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(setCookies(response)).toEqual([]);
    const { family, familyCode } = await createdFamily(response);
    expect(family.name).toBe(NEW_FAMILY);
    expect(await rowById('families', family.id)).toMatchObject({
      clan_id: world.clan.id,
      name: NEW_FAMILY,
      name_key: NEW_FAMILY.toLowerCase(),
      created_at: TEST_NOW,
    });
    expect(familyCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
  });

  it('E01-REQ-42, E01-REQ-133: stores one active code, only as its HMAC', async () => {
    const { admin } = await asClanAdmin();

    const { family, familyCode } = await createdFamily(await createFamily(admin, NEW_FAMILY));

    const codes = await codesOf(family.id);
    expect(codes).toHaveLength(1);
    expect(codes[0]).toMatchObject({
      status: 'active',
      ended_at: null,
      code_hmac: await expectedCodeHmac(familyCode),
    });
    await expectNotStored(familyCode);
  });

  it('E01-REQ-42: the code of the new Family lets a phone in, and a person join', async () => {
    const { admin } = await asClanAdmin();
    const { family, familyCode } = await createdFamily(await createFamily(admin, NEW_FAMILY));
    const phone = new Browser(admin.app);

    expect((await redeem(phone, familyCode)).status).toBe(200);
    expect((await createProfile(phone)).status).toBe(201);

    const listed = (await families(admin)).find((f) => f.id === family.id);
    expect(listed).toEqual({
      id: family.id,
      name: NEW_FAMILY,
      hasActiveCode: true,
      activeMemberCount: 1,
    });
  });

  it('E01-REQ-42: two Families get two different codes', async () => {
    const { admin } = await asClanAdmin();

    const one = await createdFamily(await createFamily(admin, NEW_FAMILY));
    const two = await createdFamily(await createFamily(admin, 'Olivo Siete'));

    expect(one.familyCode).not.toBe(two.familyCode);
  });

  it.each([
    ['spaces around and doubled', '  Olivo   Seis ', 'Olivo Seis'],
    ['a typographic apostrophe', 'Olivo d’Oro', "Olivo d'Oro"],
    ['a decomposed accent', 'Olivo Ane\u0301mona', 'Olivo Anémona'],
    ['24 characters', 'O'.repeat(24), 'O'.repeat(24)],
  ])('E01-REQ-166: stores and answers %s as normalised', async (_name, typed, stored) => {
    const { admin } = await asClanAdmin();

    const response = await createFamily(admin, typed);

    const raw = (await response.clone().json()) as { family: { id: string; name: string } };
    await createdFamily(response);
    expect(raw.family.name).toBe(stored);
    expect(await rowById('families', raw.family.id)).toMatchObject({
      name: stored,
      name_key: stored.toLowerCase(),
    });
  });

  it.each([
    ['an empty name', ''],
    ['only spaces', '   '],
    ['25 characters', 'O'.repeat(25)],
    ['an emoji', 'Olivo 🌳'],
    ['markup', '<b>Olivo</b>'],
    ['a line break inside', 'Olivo\nSeis'],
    ['a direction control', 'Olivo\u202E'],
    ['a number instead of text', 7],
    ['no name', undefined],
  ])('E01-REQ-166: rejects %s and writes nothing', async (_name, name) => {
    const { admin } = await asClanAdmin();
    const before = await snapshotExceptRenewal();

    await expectInvalid(await createFamily(admin, name), ['name']);

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it.each([
    ['the same name', 'Olivo Dos'],
    ['other case', 'oLIVO dOS'],
    ['other spaces', '  Olivo   Dos '],
  ])('E01-REQ-42: %s of a Family of the Clan answers name_taken', async (_name, name) => {
    const { admin } = await asClanAdmin();
    const before = await snapshotExceptRenewal();

    await expectCode(await createFamily(admin, name), 409, 'name_taken');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-42: asking again after a lost answer answers name_taken and issues no code', async () => {
    const { admin } = await asClanAdmin();
    const { family } = await createdFamily(await createFamily(admin, NEW_FAMILY));

    await expectCode(await createFamily(admin, NEW_FAMILY), 409, 'name_taken');

    expect(await codesOf(family.id)).toHaveLength(1);
  });
});

describe('the Families that the clan admin sees', () => {
  it('E01-REQ-133: says whether each has an active code, never the code, in the order of the name', async () => {
    const { world, admin } = await asClanAdmin();
    const never = await seedFamily(world.clan.id, 'Olivo Cero');
    const annulled = await seedFamily(world.clan.id, 'Olivo Nueve');
    await seedFamilyCode(annulled.id, 'ANVXXXXXXX', 'annulled');

    const response = await listFamilies(admin);

    const text = await response.clone().text();
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await expectOk(response, adminFamiliesResponseSchema)).families).toEqual([
      { id: never.id, name: 'Olivo Cero', hasActiveCode: false, activeMemberCount: 0 },
      { id: world.familyB.id, name: 'Olivo Dos', hasActiveCode: true, activeMemberCount: 2 },
      { id: annulled.id, name: 'Olivo Nueve', hasActiveCode: false, activeMemberCount: 0 },
      { id: world.familyA.id, name: 'Olivo Uno', hasActiveCode: true, activeMemberCount: 3 },
    ]);
    expect(text).not.toContain(CODE_A);
    for (const code of await rows('family_codes')) {
      expect(text).not.toContain(String(code.code_hmac));
    }
  });

  it('E01-REQ-133: gives 100 Families at most', async () => {
    const { world, admin } = await asClanAdmin();
    for (let n = 0; n < 99; n += 1) await seedFamily(world.clan.id, `Relleno ${n}`);

    expect(await families(admin)).toHaveLength(100);
  });
});

describe('issuing a code', () => {
  it('E01-REQ-43: replaces the active one and stores only the HMAC of the new one', async () => {
    const { world, admin } = await asClanAdmin();
    admin.app.clock.advance(MINUTE);
    const version = await familyVersion(world.familyB.id);

    const response = await issueCode(admin, world.familyB.id);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(setCookies(response)).toEqual([]);
    const code = await issuedCode(response);
    const codes = await codesOf(world.familyB.id);
    expect(codes).toHaveLength(2);
    expect(codes.find((c) => c.id === world.codeB.id)).toMatchObject({
      status: 'replaced',
      ended_at: TEST_NOW + MINUTE,
    });
    expect(codes.filter((c) => c.status === 'active')).toEqual([
      expect.objectContaining({ code_hmac: await expectedCodeHmac(code), ended_at: null }),
    ]);
    expect(await familyVersion(world.familyB.id)).toBe(version + 1);
    await expectNotStored(code);
  });

  it('E01-REQ-43: the old code stops working and the new one works', async () => {
    const { world, admin } = await asClanAdmin();

    const code = await issuedCode(await issueCode(admin, world.familyB.id));

    await expectCode(await redeem(new Browser(admin.app), CODE_B), 401, 'family_code_invalid');
    expect(await redeemStatus(admin, code)).toBe(200);
  });

  it('E01-REQ-43: the passes and sessions already granted stay', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone, pass } = await phoneOf(admin, world.other, world.codeB.id);
    const shared = await passOf(admin, world.familyB.id, world.codeB.id);
    const before = await snapshot();

    expect((await issueCode(admin, world.familyB.id)).status).toBe(200);

    expect(await rowById('device_passes', pass.id)).toMatchObject({
      status: 'active',
      ended_at: null,
    });
    expect((await snapshot()).sessions).toHaveLength(before.sessions?.length ?? 0);
    expect((await phone.get('/api/me')).status).toBe(200);
    expect((await shared.phone.get('/api/profiles')).status).toBe(200);
    expect((await login(shared.phone, world.other.id, PIN)).status).toBe(200);
  });

  it.each(['never had one', 'had it annulled'])(
    'E01-REQ-42: issues the first code of a Family that %s',
    async (state) => {
      const { world, admin } = await asClanAdmin();
      const family = await seedFamily(world.clan.id, NEW_FAMILY);
      if (state === 'had it annulled') await seedFamilyCode(family.id, 'ANVXXXXXXX', 'annulled');

      const code = await issuedCode(await issueCode(admin, family.id));

      expect((await codesOf(family.id)).filter((c) => c.status === 'active')).toHaveLength(1);
      expect(await redeemStatus(admin, code)).toBe(200);
      expect(await redeemStatus(admin, 'ANVXXXXXXX')).toBe(401);
    },
  );

  it('E01-REQ-43: touches no other Family', async () => {
    const { world, admin } = await asClanAdmin();
    const before = await codesOf(world.familyA.id);
    const version = await familyVersion(world.familyA.id);

    await issuedCode(await issueCode(admin, world.familyB.id));

    expect(await codesOf(world.familyA.id)).toEqual(before);
    expect(await familyVersion(world.familyA.id)).toBe(version);
    expect(await redeemStatus(admin, CODE_A)).toBe(200);
  });
});

describe('annulling a code', () => {
  it('E01-REQ-44: answers {} and marks the code annulled', async () => {
    const { world, admin } = await asClanAdmin();
    admin.app.clock.advance(MINUTE);
    const version = await familyVersion(world.familyB.id);

    const response = await annulCode(admin, world.familyB.id);

    expect(setCookies(response)).toEqual([]);
    expect(await expectOk(response, emptySchema)).toEqual({});
    expect(await codesOf(world.familyB.id)).toEqual([
      expect.objectContaining({ status: 'annulled', ended_at: TEST_NOW + MINUTE }),
    ]);
    expect(await familyVersion(world.familyB.id)).toBe(version + 1);
    await expectCode(await redeem(new Browser(admin.app), CODE_B), 401, 'family_code_invalid');
    expect((await families(admin)).find((f) => f.id === world.familyB.id)?.hasActiveCode).toBe(
      false,
    );
  });

  it('E01-REQ-44: marks every pass of the Family annulled, also the released and older ones, and deletes none', async () => {
    const { world, admin } = await asClanAdmin();
    const old = await seedFamilyCode(world.familyB.id, 'VXXXXXXXXX', 'replaced');
    const active = await seedDevicePass(world.familyB.id, world.codeB.id);
    const released = await seedDevicePass(world.familyB.id, world.codeB.id, 'released');
    const older = await seedDevicePass(world.familyB.id, old.id);
    const elsewhere = await seedDevicePass(world.familyA.id, world.codeA.id);
    await update('device_passes', released.id, { ended_at: TEST_NOW - DAY });
    admin.app.clock.advance(MINUTE);

    expect((await annulCode(admin, world.familyB.id)).status).toBe(200);

    expect(await passesOf(world.familyB.id)).toHaveLength(3);
    for (const pass of [active, older]) {
      expect(await rowById('device_passes', pass.id)).toMatchObject({
        status: 'annulled',
        ended_at: TEST_NOW + MINUTE,
      });
    }
    expect(await rowById('device_passes', released.id)).toMatchObject({
      status: 'annulled',
      ended_at: TEST_NOW - DAY,
    });
    expect((await rowById('device_passes', elsewhere.id))?.status).toBe('active');
  });

  it('E01-REQ-44: an annulled pass gives no access: no list, no new profile and no login', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await passOf(admin, world.familyB.id, world.codeB.id);

    await annulCode(admin, world.familyB.id);
    const before = await snapshot();

    for (const response of [
      await phone.get('/api/profiles'),
      await createProfile(phone),
      await login(phone, world.other.id, PIN),
    ]) {
      expect(setCookies(response)).toEqual([]);
      await expectCode(response, 401, 'unauthenticated');
    }
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-44: closes no session, and a session opened before keeps working', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone, session } = await phoneOf(admin, world.other, world.codeB.id);

    await annulCode(admin, world.familyB.id);

    expect(await rowById('sessions', session.id)).toBeDefined();
    expect((await phone.get('/api/me')).status).toBe(200);
  });

  it('E01-REQ-44: the clan admin who annuls the code of their own Family goes on administering', async () => {
    const { world, admin, adminPass } = await asClanAdmin();

    expect((await annulCode(admin, world.familyA.id)).status).toBe(200);
    const code = await issuedCode(await issueCode(admin, world.familyA.id));

    expect((await rowById('device_passes', adminPass.id))?.status).toBe('annulled');
    expect(await redeemStatus(admin, code)).toBe(200);
  });

  it.each(['never had a code', 'had it annulled'])(
    'E01-REQ-44: a Family that %s answers state_changed',
    async (state) => {
      const { world, admin } = await asClanAdmin();
      const family = await seedFamily(world.clan.id, NEW_FAMILY);
      if (state === 'had it annulled') await seedFamilyCode(family.id, 'ANVXXXXXXX', 'annulled');
      const before = await snapshotExceptRenewal();

      await expectCode(await annulCode(admin, family.id), 409, 'state_changed');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-44: issuing another code does not bring back an annulled pass', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone, pass } = await passOf(admin, world.familyB.id, world.codeB.id);
    await annulCode(admin, world.familyB.id);

    await issuedCode(await issueCode(admin, world.familyB.id));

    expect((await rowById('device_passes', pass.id))?.status).toBe('annulled');
    await expectCode(await phone.get('/api/profiles'), 401, 'unauthenticated');
  });

  it('E01-REQ-132: the new code on that device gives the new pass the history of the annulled one', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone, pass } = await passOf(admin, world.familyB.id, world.codeB.id);
    const second = await seedMember(world.familyB.id, { name: 'Gala' });
    await seedEntry(pass.id, world.other.id, TEST_NOW - DAY);
    await seedEntry(pass.id, second.id, TEST_NOW - 2 * DAY);
    await annulCode(admin, world.familyB.id);
    const code = await issuedCode(await issueCode(admin, world.familyB.id));

    expect((await redeem(phone, code)).status).toBe(200);

    const fresh = (await passesOf(world.familyB.id)).find((p) => p.status === 'active');
    expect(fresh?.id).not.toBe(pass.id);
    expect(
      (await historyOf(String(fresh?.id))).map((h) => [h.member_id, h.last_entered_at]).sort(),
    ).toEqual(
      [
        [world.other.id, TEST_NOW - DAY],
        [second.id, TEST_NOW - 2 * DAY],
      ].sort(),
    );
  });
});

describe('closing the sessions of a Family', () => {
  it('E01-REQ-46: deletes every session of its Members and nothing else', async () => {
    const { world, admin, adminSession } = await asClanAdmin();
    const one = await phoneOf(admin, world.other, world.codeB.id);
    const two = await phoneOf(admin, world.other, world.codeB.id);
    const tutor = await phoneOf(admin, world.otherTutor, world.codeB.id);
    const elsewhere = await phoneOf(admin, world.kid, world.codeA.id);
    const before = await snapshotExceptRenewal();

    const response = await closeSessions(admin, world.familyB.id);

    expect(setCookies(response)).toEqual([]);
    expect(await expectOk(response, emptySchema)).toEqual({});
    for (const { session } of [one, two, tutor]) {
      expect(await rowById('sessions', session.id)).toBeUndefined();
    }
    expect(await rowById('sessions', elsewhere.session.id)).toBeDefined();
    expect(await rowById('sessions', adminSession.id)).toBeDefined();
    const after = await snapshotExceptRenewal();
    expect(after.device_passes).toEqual(before.device_passes);
    expect(after.family_codes).toEqual(before.family_codes);
    expect(after.members).toEqual(before.members);
    await expectCode(await one.phone.get('/api/me'), 401, 'unauthenticated');
    // The pass stays: the person goes back to the PIN.
    expect((await login(one.phone, world.other.id, PIN)).status).toBe(200);
  });

  it('E01-REQ-46: closes the own session of a clan admin of that Family too', async () => {
    const { world, admin } = await asClanAdmin();
    const kid = await phoneOf(admin, world.kid, world.codeA.id);

    expect((await closeSessions(admin, world.familyA.id)).status).toBe(200);

    expect(await sessionsOf(world.admin.id)).toEqual([]);
    expect(await sessionsOf(world.kid.id)).toEqual([]);
    await expectCode(await admin.get('/api/me'), 401, 'unauthenticated');
    await expectCode(await kid.phone.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-46: repeating it, or a Family without sessions, answers 200', async () => {
    const { world, admin } = await asClanAdmin();
    await seedSession(world.other.id, (await seedDevicePass(world.familyB.id, world.codeB.id)).id);

    expect((await closeSessions(admin, world.familyB.id)).status).toBe(200);
    expect((await closeSessions(admin, world.familyB.id)).status).toBe(200);

    expect(await sessionsOf(world.other.id)).toEqual([]);
  });

  it('E01-REQ-46, E01-REQ-146: no code reaches the console when codes are issued', async () => {
    const output = captureConsole();
    const { world, admin } = await asClanAdmin();

    const code = await issuedCode(await issueCode(admin, world.familyB.id));

    expect(output.text()).not.toContain(code);
    expect(output.text()).not.toContain(code.replace('-', ''));
  });
});
