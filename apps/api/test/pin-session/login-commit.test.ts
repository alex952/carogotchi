/** What changes between the check of the PIN and the batch that opens the session. */
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser, SESSION, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { expectedPinHmac, rows, update } from '../support/inspect';
import {
  devicePassMembers,
  expectIncorrect,
  expectWait,
  lockState,
  MINUTE,
  securityEvents,
} from '../support/pin-session';
import { hookedStore } from '../support/store-hooks';
import { login, OTHER_PIN, PIN, seedWorld, withPass } from '../support/world';

beforeEach(resetDatabase);

async function raceLogin(change: (memberId: string, salt: string) => Promise<unknown>, failed = 0) {
  const world = await seedWorld();
  await update('members', world.kid.id, { pin_failed_count: failed });
  const { store, guardedBatches } = hookedStore({
    before: () => change(world.kid.id, String(world.kid.pin_salt)),
  });
  const phone = newBrowser({ store });
  await withPass(phone, world.familyA.id, world.codeA.id);
  const response = await login(phone, world.kid.id, PIN);
  expect(guardedBatches(), 'the login commits with a guard').toBeGreaterThan(0);
  return { world, phone, response };
}

const retire = (memberId: string) =>
  update('members', memberId, { status: 'retired', pin_hmac: null, pin_salt: null });

const changePin = async (memberId: string, salt: string) =>
  update('members', memberId, { pin_hmac: await expectedPinHmac(memberId, salt, OTHER_PIN) });

async function expectNothingOpened(response: Response) {
  expect(setCookies(response).filter((c) => c.name === SESSION && c.value !== '')).toEqual([]);
  expect(await rows('sessions')).toEqual([]);
  expect(await devicePassMembers()).toEqual([]);
}

describe('the batch that opens a session', () => {
  it('E01-REQ-92: a Member retired between the check and the commit answers not_found and opens nothing', async () => {
    const { response } = await raceLogin(retire);

    await expectEnvelope(response.clone(), 404, 'not_found');
    await expectNothingOpened(response);
  });

  it('E01-REQ-92, E01-REQ-86: a PIN changed during the retry answers pin_incorrect', async () => {
    const { response } = await raceLogin(changePin);

    await expectIncorrect(response.clone());
    await expectNothingOpened(response);
  });

  it('E01-REQ-86, E01-REQ-31, E01-REQ-75: the wait that the reservation had started stands after that answer', async () => {
    const { world, phone, response } = await raceLogin(changePin, 4);

    await expectIncorrect(response);
    expect(await lockState(world.kid.id)).toEqual({
      count: 5,
      lockedUntil: TEST_NOW + 15 * MINUTE,
    });
    // It is a wait like any other, so it is recorded (E01-REQ-75).
    expect((await securityEvents()).map((e) => [e.type, e.member_id])).toEqual([
      ['pin_wait_started', world.kid.id],
    ]);
    await expectWait(await login(phone, world.kid.id, OTHER_PIN), 900);
  });
});
