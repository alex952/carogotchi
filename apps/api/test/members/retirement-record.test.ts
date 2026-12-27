/** The security record of retiring and reactivating (E01-REQ-147) and what the logs may say. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { phoneOf, withoutSecurityRecord } from '../support/admin';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectCode } from '../support/entry-and-me';
import { expectEvents, fillFamily } from '../support/families';
import { snapshotExceptRenewal } from '../support/inspect';
import { ADMINISTRATORS, actingAs } from '../support/members';
import { MINUTE, securityEvents } from '../support/pin-session';
import { listRetired, reactivatedPin, reactivateMember, retireMember } from '../support/retirement';
import { seedMember } from '../support/seed';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

describe('one event for each command, with ids, type and instant only', () => {
  it.each(ADMINISTRATORS)('E01-REQ-147: member_retired by the %s', async (who) => {
    const { world, phone, pass } = await actingAs(who);
    phone.app.clock.advance(MINUTE);

    expect((await retireMember(phone, world.kid.id)).status).toBe(200);

    await expectEvents({
      type: 'member_retired',
      memberId: world.kid.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
      at: TEST_NOW + MINUTE,
    });
  });

  it.each([
    ['', {}],
    [', also with another name, which records nothing else', { displayName: 'Lalo' }],
  ])('E01-REQ-147: member_reactivated, about their Family%s', async (_name, body) => {
    const { world, phone, pass } = await actingAs('admin');

    expect((await reactivateMember(phone, world.retired.id, body)).status).toBe(200);

    await expectEvents({
      type: 'member_reactivated',
      memberId: world.retired.id,
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
  });

  it('E01-REQ-147: a refused command and the list record nothing', async () => {
    const { world, phone } = await actingAs('admin');
    await expectCode(await retireMember(phone, world.retired.id), 409, 'state_changed');
    await expectCode(await reactivateMember(phone, world.kid.id), 409, 'state_changed');
    expect((await listRetired(phone)).status).toBe(200);
    await fillFamily(world.familyB.id);
    await expectCode(await reactivateMember(phone, world.retired.id), 409, 'family_full');

    expect(await securityEvents()).toEqual([]);
  });

  it.each([
    ['member.retire', retireMember, 'kid'],
    ['member.reactivate', reactivateMember, 'retired'],
  ] as const)(
    'E01-REQ-147: %s whose event cannot be saved changes nothing',
    async (_name, command, target) => {
      const { world, phone } = await actingAs('admin');
      await phoneOf(phone, world.kid, world.codeA.id);
      const before = await snapshotExceptRenewal();
      captureConsole();

      await withoutSecurityRecord(async () => {
        await expectCode(await command(phone, world[target].id), 500, 'internal');
      });

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-147: no name, PIN or token reaches the console', async () => {
    const output = captureConsole();
    const { world, phone } = await actingAs('admin');
    const gone = await seedMember(world.familyB.id, { name: 'Zafiro', retired: true });
    await seedMember(world.familyB.id, { name: 'Zafiro' });

    await retireMember(phone, world.kid.id);
    await retireMember(phone, world.kid.id);
    await listRetired(phone);
    await reactivateMember(phone, gone.id);
    await reactivateMember(phone, gone.id, { displayName: 'Zircon_' });
    const pin = await reactivatedPin(
      await reactivateMember(phone, gone.id, { displayName: 'Zircon' }),
    );

    const text = output.text();
    for (const secret of [
      'Zafiro',
      'Zircon',
      'Bruno',
      'Retirada',
      phone.jar.get('__Host-session') as string,
      phone.jar.get('__Host-device') as string,
    ]) {
      expect(text).not.toContain(secret);
    }
    // Ids, instants and durations are digits too: a PIN counts only as a whole value.
    expect(text).not.toMatch(new RegExp(`(^|["\\s=:])${pin}($|["\\s,}])`, 'm'));
  });
});
