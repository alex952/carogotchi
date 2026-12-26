import { choosePinRequestSchema, meSchema } from '@caromagotchi/contracts/auth';
import { emptySchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, newBrowser, SESSION } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { expectedPinHmac, rowById, rows, snapshot, update } from '../support/inspect';
import { hookedStore } from '../support/store-hooks';
import {
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  seedWorld,
  THIRD_PIN,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

/** The kid has a temporary PIN (`PIN`) and has just entered with it. */
async function choosing() {
  const world = await seedWorld();
  await update('members', world.kid.id, { pin_temporary: 1 });
  const phone = newBrowser();
  const { session, pass } = await withSession(phone, world.kid, world.codeA.id);
  return { world, phone, session, pass };
}

const choose = (browser: Browser, newPin: unknown) =>
  browser.post('/api/me/pin/choose', { newPin });

describe('POST /api/me/pin/choose', () => {
  it('E01-REQ-24: stores the new PIN and lifts the restriction, keeping the session', async () => {
    const { phone, session } = await choosing();
    expect(choosePinRequestSchema.parse({ newPin: OTHER_PIN })).toBeTruthy();

    expect(await expectOk(await choose(phone, OTHER_PIN), emptySchema)).toEqual({});

    const me = await expectOk(await phone.get('/api/me'), meSchema);
    expect(me.mustChoosePin).toBe(false);
    expect((await rows('sessions')).map((s) => s.id)).toEqual([session.id]);
  });

  it('E01-REQ-27: stores the chosen PIN as an HMAC with a new salt', async () => {
    const { world, phone } = await choosing();

    await choose(phone, OTHER_PIN);

    const member = await rowById('members', world.kid.id);
    expect(member?.pin_temporary).toBe(0);
    expect(member?.pin_salt).toMatch(/^[0-9a-f]{32}$/);
    expect(member?.pin_salt).not.toBe(world.kid.pin_salt);
    expect(member?.pin_hmac).toBe(
      await expectedPinHmac(world.kid.id, String(member?.pin_salt), OTHER_PIN),
    );
  });

  it('E01-REQ-24: the temporary PIN stops working once another is chosen', async () => {
    const { world, phone } = await choosing();
    await choose(phone, OTHER_PIN);
    await phone.post('/api/session/logout');

    await expectEnvelope(await login(phone, world.kid.id, PIN), 401, 'pin_incorrect');
    const me = await expectOk(await login(phone, world.kid.id, OTHER_PIN), meSchema);
    expect(me.mustChoosePin).toBe(false);
  });

  it('E01-REQ-24: closes the other sessions opened with the temporary PIN', async () => {
    const { world, phone } = await choosing();
    const other = new Browser(phone.app);
    await withSession(other, world.kid, world.codeA.id);
    const bystander = new Browser(phone.app);
    await withSession(bystander, world.admin, world.codeA.id);

    await choose(phone, OTHER_PIN);

    await expectEnvelope(await other.get('/api/me'), 401, 'unauthenticated');
    expect((await phone.get('/api/me')).status).toBe(200);
    expect((await bystander.get('/api/me')).status).toBe(200);
  });

  it('E01-REQ-24: repeating it answers state_changed and keeps the first PIN', async () => {
    const { phone } = await choosing();
    await choose(phone, OTHER_PIN);
    const before = await rows('members');

    await expectEnvelope(await choose(phone, THIRD_PIN), 409, 'state_changed');

    expect(await rows('members')).toEqual(before);
  });

  it('E01-REQ-24: without a temporary PIN it answers state_changed and writes nothing', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withSession(phone, world.kid, world.codeA.id);
    const members = await rows('members');

    await expectEnvelope(await choose(phone, OTHER_PIN), 409, 'state_changed');

    expect(await rows('members')).toEqual(members);
  });

  it('E01-REQ-24: of two simultaneous choices one wins and the other gets state_changed', async () => {
    const { world, phone } = await choosing();

    const [first, second] = await Promise.all([choose(phone, OTHER_PIN), choose(phone, THIRD_PIN)]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    await expectEnvelope(first.status === 409 ? first : second, 409, 'state_changed');
    const winner = first.status === 200 ? OTHER_PIN : THIRD_PIN;
    const member = await rowById('members', world.kid.id);
    expect(member?.pin_hmac).toBe(
      await expectedPinHmac(world.kid.id, String(member?.pin_salt), winner),
    );
  });

  it('E01-REQ-14: answers unauthenticated without a session, writing nothing', async () => {
    const { phone } = await choosing();
    phone.jar.delete(SESSION);
    const before = await snapshot();

    await expectEnvelope(await choose(phone, OTHER_PIN), 401, 'unauthenticated');

    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['a missing PIN', {}, ['newPin']],
    ['3 digits', { newPin: '407' }, ['newPin']],
    ['letters', { newPin: 'abcd' }, ['newPin']],
    ['a number', { newPin: 6284 }, ['newPin']],
    ['the confirmation too', { newPin: OTHER_PIN, confirm: OTHER_PIN }, ['confirm']],
    ['another Member', { newPin: OTHER_PIN, memberId: 'x' }, ['memberId']],
  ])('E01-REQ-24: rejects %s with validation_failed', async (_name, body, fields) => {
    const { phone } = await choosing();
    const members = await rows('members');

    const response = await phone.post('/api/me/pin/choose', body);

    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual(fields);
    expect(await rows('members')).toEqual(members);
  });

  it('E01-REQ-24: answers conflict after three attempts that lose the race', async () => {
    const world = await seedWorld();
    await update('members', world.kid.id, { pin_temporary: 1 });
    const original = String(world.kid.pin_hmac);
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => update('members', world.kid.id, { pin_hmac: 'f'.repeat(64) }),
      after: () => update('members', world.kid.id, { pin_hmac: original }),
    });
    const phone = newBrowser({ store });
    await withSession(phone, world.kid, world.codeA.id);

    await expectEnvelope(await choose(phone, OTHER_PIN), 409, 'conflict');

    expect(guardedBatches()).toBe(3);
    expect(await rowById('members', world.kid.id)).toMatchObject({
      pin_hmac: original,
      pin_temporary: 1,
    });
  });

  it('E01-REQ-24: a new browser with only the pass cannot choose the PIN of a profile', async () => {
    const { world, phone } = await choosing();
    const stranger = new Browser(phone.app);
    await withPass(stranger, world.familyA.id, world.codeA.id);

    await expectEnvelope(await choose(stranger, OTHER_PIN), 401, 'unauthenticated');
  });
});
