/** The security record of the three commands of slice A (E01-REQ-147) and what the logs may say. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { phoneOf, withoutSecurityRecord } from '../support/admin';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectCode } from '../support/entry-and-me';
import { expectEvents } from '../support/families';
import { snapshotExceptRenewal } from '../support/inspect';
import {
  ADMINISTRATORS,
  actingAs,
  added,
  addMember,
  COMMANDS,
  renameMember,
  resetPin,
  temporaryPinOf,
} from '../support/members';
import { MINUTE, securityEvents } from '../support/pin-session';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

describe.each(ADMINISTRATORS)('one event for each command of the %s', (who) => {
  it('E01-REQ-147: member_added, about the new Member, with ids, type and instant only', async () => {
    const { world, phone, pass } = await actingAs(who);
    phone.app.clock.advance(MINUTE);

    const { member } = await added(await addMember(phone, world.familyA.id));

    await expectEvents({
      type: 'member_added',
      memberId: member.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
      at: TEST_NOW + MINUTE,
    });
  });

  it.each([
    ['member_renamed', renameMember],
    ['member_pin_reset', resetPin],
  ] as const)('E01-REQ-147: %s, about that Member', async (type, command) => {
    const { world, phone, pass } = await actingAs(who);
    phone.app.clock.advance(MINUTE);

    expect((await command(phone, world.kid.id)).status).toBe(200);

    await expectEvents({
      type,
      memberId: world.kid.id,
      familyId: world.familyA.id,
      devicePassId: pass.id,
      at: TEST_NOW + MINUTE,
    });
  });
});

describe('the record and the logs', () => {
  it('E01-REQ-147: the Family recorded is that of the Member, not that of who acts', async () => {
    const { world, phone, pass } = await actingAs('admin');

    await resetPin(phone, world.other.id);

    await expectEvents({
      type: 'member_pin_reset',
      memberId: world.other.id,
      familyId: world.familyB.id,
      devicePassId: pass.id,
    });
  });

  it('E01-REQ-147: a refused command records nothing', async () => {
    const { world, phone } = await actingAs('tutor');

    await expectCode(
      await addMember(phone, world.familyA.id, { displayName: 'Bruno', avatarId: 'avatar-1' }),
      409,
      'name_taken',
    );
    await expectCode(await renameMember(phone, world.kid.id, 'Alba'), 409, 'name_taken');
    await expectCode(await resetPin(phone, world.other.id), 403, 'forbidden');
    phone.app.clock.advance(11 * MINUTE);
    await expectCode(await resetPin(phone, world.kid.id), 403, 'pin_required');

    expect(await securityEvents()).toEqual([]);
  });

  it.each(COMMANDS)(
    'E01-REQ-147: %s whose event cannot be saved changes nothing',
    async (_name, command) => {
      const { world, phone } = await actingAs('tutor');
      await phoneOf(phone, world.kid, world.codeA.id);
      const before = await snapshotExceptRenewal();
      captureConsole();

      await withoutSecurityRecord(async () => {
        await expectCode(await command(phone, world.familyA.id, world.kid.id), 500, 'internal');
      });

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-147: no name, PIN or token reaches the console', async () => {
    const output = captureConsole();
    const { world, phone } = await actingAs('tutor');

    const { temporaryPin: first } = await added(
      await addMember(phone, world.familyA.id, { displayName: 'Zafiro', avatarId: 'avatar-4' }),
    );
    await addMember(phone, world.familyA.id, { displayName: 'Zafiro', avatarId: 'avatar-4' });
    await addMember(phone, world.familyA.id, { displayName: 'Za_firo', avatarId: 'avatar-4' });
    await renameMember(phone, world.kid.id, 'Zircon');
    await renameMember(phone, world.kid.id, 'Zircon_');
    const second = await temporaryPinOf(await resetPin(phone, world.kid.id));
    await resetPin(phone, world.other.id);

    const text = output.text();
    for (const secret of [
      'Zafiro',
      'Za_firo',
      'Zircon',
      'Bruno',
      'Clara',
      'Tutora',
      phone.jar.get('__Host-session') as string,
      phone.jar.get('__Host-device') as string,
    ]) {
      expect(text).not.toContain(secret);
    }
    // Ids, instants and durations are digits too: a PIN counts only as a whole value.
    for (const pin of [first, second]) {
      expect(text).not.toMatch(new RegExp(`(^|["\\s=:])${pin}($|["\\s,}])`, 'm'));
    }
  });
});
