/**
 * The security record of administration (E01-REQ-146 and 168) and that each event goes in the
 * batch of its command. Meaning of each id: AD-31.
 */
import { resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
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
  listMembers,
  NEW_CLAN_NAME,
  NEW_FAMILY,
  phoneOf,
  type Roles,
  renameClan,
  setRole,
  withoutSecurityRecord,
} from '../support/admin';
import { type Browser, newBrowser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectCode, verifyPin } from '../support/entry-and-me';
import { codesOf, expectEvents } from '../support/families';
import { rowById, rows, snapshotExceptRenewal } from '../support/inspect';
import { MINUTE, securityEvents } from '../support/pin-session';
import { seedDevicePass } from '../support/seed';
import { expectOk, PIN, resetClanAdmin } from '../support/world';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

type Command = readonly [string, (admin: Browser, world: Roles) => Promise<Response>];

const COMMANDS: readonly Command[] = [
  ['families.create', (admin) => createFamily(admin, NEW_FAMILY)],
  ['familyCode.issue', (admin, world) => issueCode(admin, world.familyB.id)],
  ['familyCode.annul', (admin, world) => annulCode(admin, world.familyB.id)],
  ['familySessions.close', (admin, world) => closeSessions(admin, world.familyB.id)],
  ['member.setRole', (admin, world) => setRole(admin, world.other.id, 'family_admin')],
  ['clan.rename', (admin) => renameClan(admin, NEW_CLAN_NAME)],
];

describe('one event for each command, with ids, type and instant only', () => {
  it('E01-REQ-146: creating a Family records family_created alone', async () => {
    const { admin, adminPass } = await asClanAdmin();

    const { family } = await createdFamily(await createFamily(admin, NEW_FAMILY));

    await expectEvents({ type: 'family_created', familyId: family.id, devicePassId: adminPass.id });
  });

  it.each([
    ['family_code_issued', issueCode],
    ['family_code_annulled', annulCode],
    ['family_sessions_closed', closeSessions],
  ] as const)('E01-REQ-146: records %s about the Family', async (type, command) => {
    const { world, admin, adminPass } = await asClanAdmin();
    admin.app.clock.advance(MINUTE);

    expect((await command(admin, world.familyB.id)).status).toBe(200);

    await expectEvents({
      type,
      familyId: world.familyB.id,
      devicePassId: adminPass.id,
      at: TEST_NOW + MINUTE,
    });
  });

  it.each([
    ['naming', 'other', 'family_admin'],
    ['dismissing', 'otherTutor', 'member'],
  ] as const)(
    'E01-REQ-146: %s records member_role_changed about that Member and their Family',
    async (_name, who, role) => {
      const { world, admin, adminPass } = await asClanAdmin();

      expect((await setRole(admin, world[who].id, role)).status).toBe(200);

      await expectEvents({
        type: 'member_role_changed',
        memberId: world[who].id,
        familyId: world.familyB.id,
        devicePassId: adminPass.id,
      });
    },
  );

  it('E01-REQ-146: a pass that no longer is valid is still the one recorded', async () => {
    const { world, admin, adminPass } = await asClanAdmin();

    await annulCode(admin, world.familyA.id);
    admin.app.clock.advance(MINUTE);
    await renameClan(admin, NEW_CLAN_NAME);

    expect((await rowById('device_passes', adminPass.id))?.status).toBe('annulled');
    await expectEvents(
      { type: 'family_code_annulled', familyId: world.familyA.id, devicePassId: adminPass.id },
      { type: 'clan_renamed', devicePassId: adminPass.id, at: TEST_NOW + MINUTE },
    );
  });

  it('E01-REQ-146: the lists and the PIN written again record nothing', async () => {
    const { world, admin } = await asClanAdmin();

    expect((await listFamilies(admin)).status).toBe(200);
    expect((await listMembers(admin, world.familyB.id)).status).toBe(200);
    expect((await verifyPin(admin, PIN)).status).toBe(200);

    await expectEvents();
  });

  it('E01-REQ-146: a refused command records nothing', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.otherTutor, world.codeB.id);

    await expectCode(await createFamily(admin, 'Olivo Dos'), 409, 'name_taken');
    await expectCode(await setRole(admin, world.other.id, 'member'), 409, 'state_changed');
    await expectCode(await issueCode(phone, world.familyB.id), 403, 'forbidden');
    await annulCode(admin, world.familyB.id);
    await expectCode(await annulCode(admin, world.familyB.id), 409, 'state_changed');
    admin.app.clock.advance(11 * MINUTE);
    await expectCode(await closeSessions(admin, world.familyB.id), 403, 'pin_required');

    expect((await securityEvents()).map((event) => event.type)).toEqual(['family_code_annulled']);
  });

  it.each(COMMANDS)(
    'E01-REQ-146: %s whose event cannot be saved changes nothing',
    async (_name, command) => {
      const { world, admin } = await asClanAdmin();
      await phoneOf(admin, world.other, world.codeB.id);
      await seedDevicePass(world.familyB.id, world.codeB.id);
      const before = await snapshotExceptRenewal();
      captureConsole();

      await withoutSecurityRecord(async () => {
        await expectCode(await command(admin, world), 500, 'internal');
      });

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );
});

describe('the rescue of the clan admin (E01-REQ-146)', () => {
  it('E01-REQ-146: with a code, records the reset and family_code_issued, without a pass', async () => {
    const { world } = await asClanAdmin();
    const operator = newBrowser();

    const rescue = await expectOk(
      await resetClanAdmin(operator, { issueFamilyCode: true }),
      resetClanAdminResponseSchema,
    );

    await expectEvents(
      { type: 'clan_admin_pin_reset', memberId: world.admin.id, familyId: world.familyA.id },
      { type: 'family_code_issued', familyId: world.familyA.id },
    );
    expect((await codesOf(world.familyA.id)).map((code) => code.status).sort()).toEqual([
      'active',
      'replaced',
    ]);
    const stored = JSON.stringify(await rows('security_events'));
    expect(stored).not.toContain(rescue.familyCode as string);
  });

  it('E01-REQ-146: without a code, records no family_code_issued', async () => {
    await asClanAdmin();

    await expectOk(await resetClanAdmin(newBrowser()), resetClanAdminResponseSchema);

    expect((await securityEvents()).map((event) => event.type)).toEqual(['clan_admin_pin_reset']);
  });

  it('E01-REQ-43, E01-REQ-146: the rescue code replaces the old one and keeps the passes', async () => {
    const { world, adminPass } = await asClanAdmin();

    const rescue = await expectOk(
      await resetClanAdmin(newBrowser(), { issueFamilyCode: true }),
      resetClanAdminResponseSchema,
    );

    expect((await rowById('device_passes', adminPass.id))?.status).toBe('active');
    const phone = newBrowser();
    const code = String(rescue.familyCode);
    expect((await phone.post('/api/device-pass/redeem', { code })).status).toBe(200);
    expect((await codesOf(world.familyA.id)).filter((c) => c.status === 'active')).toHaveLength(1);
  });
});

describe('nothing personal in any log (AD-16)', () => {
  it('E01-REQ-146, E01-REQ-168: no code, name, PIN or token reaches the console', async () => {
    const output = captureConsole();
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.kid, world.codeA.id);

    const created = await createdFamily(await createFamily(admin, 'Olivo Zafiro'));
    await createFamily(admin, 'Olivo Zafiro');
    await createFamily(admin, 'Olivo <Zafiro>');
    const issued = await issuedCode(await issueCode(admin, world.familyB.id));
    await annulCode(admin, world.familyB.id);
    await closeSessions(admin, world.familyB.id);
    await setRole(admin, world.other.id, 'family_admin');
    await renameClan(admin, 'Clan Zafiro');
    await renameClan(admin, 'Clan <Zafiro>');
    await renameClan(phone, 'Clan Zafiro');
    await listFamilies(admin);
    await listMembers(admin, world.familyB.id);

    expect(created.family.name).toBe('Olivo Zafiro');
    const secrets = [
      created.familyCode,
      created.familyCode.replace('-', ''),
      issued,
      issued.replace('-', ''),
      'Zafiro',
      'Clara',
      'Bruno',
      'Olivo Dos',
      'Los Olivos',
      PIN,
      admin.jar.get('__Host-session') as string,
      admin.jar.get('__Host-device') as string,
    ];
    // Ids, instants and durations are digits too: a PIN counts only as a whole value.
    const text = output.text();
    for (const secret of secrets.filter((s) => s !== PIN)) expect(text).not.toContain(secret);
    expect(text).not.toMatch(new RegExp(`(^|["\\s=:])${PIN}($|["\\s,}])`, 'm'));
  });

  it('E01-REQ-146: neither the code nor the temporary PIN of a rescue reaches the console', async () => {
    const output = captureConsole();
    await asClanAdmin();

    const rescue = await expectOk(
      await resetClanAdmin(newBrowser(), { issueFamilyCode: true }),
      resetClanAdminResponseSchema,
    );

    const code = String(rescue.familyCode);
    expect(output.text()).not.toContain(code);
    expect(output.text()).not.toContain(code.replace('-', ''));
    // As above: digits count only as a whole value.
    expect(output.text()).not.toMatch(
      new RegExp(`(^|["\\s=:])${rescue.temporaryPin}($|["\\s,}])`, 'm'),
    );
  });
});
