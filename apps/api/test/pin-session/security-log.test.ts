/** The security record of story 1.4: which events, with which ids, and when none (AD-31). */

import {
  bootstrapResponseSchema,
  resetClanAdminResponseSchema,
} from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { operatorHeaders } from '../support/app';
import { Browser, newBrowser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, snapshot, update } from '../support/inspect';
import {
  atPinScreenOf,
  clockOf,
  consequenceOf,
  failPin,
  HOUR,
  MINUTE,
  ROLES,
  type SecurityEventRow,
  securityEvents,
} from '../support/pin-session';
import { hookedStore } from '../support/store-hooks';
import {
  bootstrap,
  CODE_A,
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  seedWorld,
  withPass,
} from '../support/world';

beforeEach(resetDatabase);

const COLUMNS = ['device_pass_id', 'family_id', 'id', 'member_id', 'occurred_at', 'type'];

/** Runs `action` while D1 refuses every new row of the record. */
async function withoutRecord(action: () => Promise<void>) {
  await testEnv.DB.prepare(
    "CREATE TRIGGER refuse_events BEFORE INSERT ON security_events BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
  ).run();
  try {
    await action();
  } finally {
    await testEnv.DB.prepare('DROP TRIGGER refuse_events').run();
  }
}

const withoutIds = (events: SecurityEventRow[]) => events.map(({ id: _id, ...rest }) => rest);

describe('waits and blocks (E01-REQ-75)', () => {
  it.each(ROLES)(
    'E01-REQ-75: each failure of a %s that starts a wait or a block records one event, with ids and instant only',
    async (role) => {
      const { phone, pass, target } = await atPinScreenOf(role);
      const last = role === 'clan_admin' ? 11 : 10;
      const expected = [];

      for (let failures = 1; failures <= last; failures += 1) {
        await login(phone, target.id, OTHER_PIN);
        const consequence = consequenceOf(role, failures);
        if (consequence === null) continue;
        expected.push({
          type: consequence === 'block' ? 'pin_blocked' : 'pin_wait_started',
          member_id: target.id,
          family_id: target.familyId,
          device_pass_id: pass.id,
          occurred_at: clockOf(phone).now(),
        });
        if (consequence !== 'block') clockOf(phone).advance(consequence.wait);
      }

      const events = await securityEvents();
      expect(withoutIds(events)).toEqual(expected);
      for (const event of events) {
        expect(Object.keys(event).sort()).toEqual(COLUMNS);
        expect(event.id).toBeTruthy();
      }
      expect(new Set(events.map((e) => e.id)).size).toBe(events.length);
    },
  );

  it('E01-REQ-75: failures 1 to 4, a right PIN and attempts during a wait or a block record nothing', async () => {
    const { phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 4);
    await login(phone, target.id, PIN);
    expect(await securityEvents()).toEqual([]);

    await failPin(phone, target, PIN, 5);
    await login(phone, target.id, PIN);
    clockOf(phone).advance(MINUTE);
    await login(phone, target.id, OTHER_PIN);
    expect(await securityEvents()).toHaveLength(1);

    await update('members', target.id, { pin_failed_count: 10, pin_locked_until: null });
    await login(phone, target.id, OTHER_PIN);
    await login(phone, target.id, PIN);
    expect(await securityEvents()).toHaveLength(1);
  });

  it('E01-REQ-75: not_found, rate_limited, unauthenticated and a weak PIN record nothing', async () => {
    const { world, phone } = await atPinScreenOf();
    await update('members', world.other.id, { pin_failed_count: 4 });

    await login(phone, world.other.id, OTHER_PIN);
    await login(newBrowser(), world.kid.id, OTHER_PIN);
    await update('members', world.kid.id, { pin_failed_count: 4, pin_temporary: 1 });
    phone.app.limiter.allow = false;
    await login(phone, world.kid.id, OTHER_PIN);
    phone.app.limiter.allow = true;
    await login(phone, world.kid.id, PIN);
    await expectEnvelope(
      await phone.post('/api/me/pin/choose', { newPin: '1234' }),
      422,
      'pin_too_weak',
    );
    await phone.post('/api/session/logout');

    expect(await securityEvents()).toEqual([]);
  });
});

describe('the operator (E01-REQ-75)', () => {
  it('E01-REQ-75: the bootstrap records clan_bootstrapped about the new clan admin', async () => {
    const operator = newBrowser();
    operator.app.clock.advance(HOUR);

    const body = await expectOk(await bootstrap(operator), bootstrapResponseSchema, 201);

    expect(withoutIds(await securityEvents())).toEqual([
      {
        type: 'clan_bootstrapped',
        member_id: body.memberId,
        family_id: body.familyId,
        device_pass_id: null,
        occurred_at: TEST_NOW + HOUR,
      },
    ]);
  });

  it.each([
    ['a rescue', {}, false],
    ['a rescue that also issues a Family code', { issueFamilyCode: true }, true],
  ])(
    'E01-REQ-75, E01-REQ-146: %s records the reset, and the code only if it issues one',
    async (_name, request, issues) => {
      const world = await seedWorld();
      const operator = newBrowser();

      await expectOk(await resetClanAdmin(operator, request), resetClanAdminResponseSchema);

      const about = { family_id: world.familyA.id, device_pass_id: null, occurred_at: TEST_NOW };
      expect(withoutIds(await securityEvents())).toEqual([
        { type: 'clan_admin_pin_reset', member_id: world.admin.id, ...about },
        ...(issues ? [{ type: 'family_code_issued', member_id: null, ...about }] : []),
      ]);
    },
  );

  it('E01-REQ-75: a refused operator command records nothing', async () => {
    const operator = newBrowser();
    // No Clan yet.
    await expectEnvelope(await resetClanAdmin(operator), 409, 'state_changed');
    expect(await securityEvents()).toEqual([]);

    await seedWorld();
    await expectEnvelope(await bootstrap(operator), 409, 'state_changed');
    const wrong = await operator.post(
      '/api/operator/reset-clan-admin',
      {},
      operatorHeaders('f'.repeat(64)),
    );
    await expectEnvelope(wrong, 404, 'not_found');
    await expectEnvelope(
      await resetClanAdmin(operator, { issueFamilyCode: 'yes' }),
      422,
      'validation_failed',
    );
    expect(await securityEvents()).toEqual([]);
  });

  it('E01-REQ-75: the event goes in the batch of the command: none when every attempt fails', async () => {
    const world = await seedWorld();
    let version = 100;
    const { store, guardedBatches } = hookedStore({
      before: () => {
        version += 1;
        return update('members', world.admin.id, { version });
      },
      once: false,
    });

    const response = await resetClanAdmin(newBrowser({ store }));

    expect(guardedBatches()).toBe(3);
    await expectEnvelope(response, 409, 'conflict');
    expect(await securityEvents()).toEqual([]);
  });

  it('E01-REQ-75: a rescue whose event cannot be saved changes nothing', async () => {
    const world = await seedWorld();
    await update('members', world.admin.id, { pin_failed_count: 10, pin_locked_until: TEST_NOW });
    const before = await snapshot();

    await withoutRecord(async () => {
      const response = await resetClanAdmin(newBrowser(), { issueFamilyCode: true });
      await expectEnvelope(response, 500, 'internal');
    });

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-75: a bootstrap whose event cannot be saved creates nothing', async () => {
    const before = await snapshot();

    await withoutRecord(async () => {
      await expectEnvelope(await bootstrap(newBrowser()), 500, 'internal');
    });

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-75: a command that succeeds on its second attempt records one event', async () => {
    const world = await seedWorld();
    const { store, guardedBatches } = hookedStore({
      before: () => update('members', world.admin.id, { version: 100 }),
    });

    await expectOk(await resetClanAdmin(newBrowser({ store })), resetClanAdminResponseSchema);

    expect(guardedBatches()).toBe(2);
    expect((await securityEvents()).map((e) => e.type)).toEqual(['clan_admin_pin_reset']);
  });
});

describe('no personal data (E01-REQ-75, AD-16)', () => {
  it('E01-REQ-75: the stored rows hold no PIN, code, name or address', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);
    for (let i = 0; i < 5; i += 1) {
      await phone.post(
        '/api/session/login',
        { memberId: world.kid.id, pin: OTHER_PIN },
        { 'x-test-client': '198.51.100.23' },
      );
    }
    const operator = new Browser(phone.app);
    const rescue = await expectOk(
      await resetClanAdmin(operator, { issueFamilyCode: true }),
      resetClanAdminResponseSchema,
    );

    const stored = await rows('security_events');
    expect(stored).toHaveLength(3);
    const ids = new Set(
      (await Promise.all(['members', 'families', 'device_passes'].map((table) => rows(table))))
        .flat()
        .map((row) => row.id),
    );
    for (const row of stored) {
      for (const column of ['member_id', 'family_id', 'device_pass_id']) {
        if (row[column] !== null) expect(ids, column).toContain(row[column]);
      }
      expect(['pin_wait_started', 'clan_admin_pin_reset', 'family_code_issued']).toContain(
        row.type,
      );
      expect(typeof row.occurred_at).toBe('number');
    }
    // Ids and instants are digits too, so secrets are compared with whole values.
    const values = stored.flatMap((row) => Object.values(row).map(String));
    for (const secret of [
      PIN,
      OTHER_PIN,
      rescue.temporaryPin,
      rescue.familyCode as string,
      CODE_A,
      'Bruno',
      'Alba',
      '198.51.100.23',
    ]) {
      expect(values).not.toContain(secret);
    }
    const text = values.join(' ');
    for (const secret of [rescue.familyCode as string, CODE_A, 'Bruno', 'Alba', '198.51.100']) {
      expect(text).not.toContain(secret);
    }
    expect((await rowById('members', world.kid.id))?.pin_failed_count).toBe(5);
  });
});
