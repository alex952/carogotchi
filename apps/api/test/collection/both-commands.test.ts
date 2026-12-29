/** What `rest` and `come-home` have in common: the body, the receipt and the limit of the day. */
import { beforeEach, describe, expect, it } from 'vitest';
import { answer, kidAtHome, stored, success, usageOf } from '../support/adoption';
import {
  bringHome,
  DAILY_MAX,
  newCommandId,
  seedAdult,
  seedResting,
  seedUsage,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { expectEnvelope } from '../support/envelope';
import { rows, sha256, snapshotExceptRenewal, update } from '../support/inspect';
import { retiredByAdmin } from '../support/retirement';
import { startOfClanDay } from '../support/seams';
import { AN_UNKNOWN_ID } from '../support/world';
import { COMMANDS, DAY, NOW as L } from './setup';

beforeEach(resetDatabase);

/** Everything but what each request renews, for one that comes a day later. */
async function game() {
  const { sessions: _, device_passes: __, ...rest } = await snapshotExceptRenewal();
  return rest;
}

describe.each(COMMANDS)('«$name»', ({ name, action, send, ready, after }) => {
  async function setUp() {
    const context = await kidAtHome();
    const pet = await ready(context.kid.id);
    return { ...context, pet, path: `/api/carogotchis/${pet.id}/${name}` };
  }

  it.each([
    ['nothing', {}, ['commandId']],
    ['a `commandId` that is not one', { commandId: 'nope' }, ['commandId']],
  ])('E05-REQ-22: with %s it is validation_failed', async (_, body, fields) => {
    const { phone, path } = await setUp();
    const before = await game();

    await expectInvalid(await phone.post(path, body), fields);

    expect(await game()).toEqual(before);
  });

  it.each([
    ['an instant', { restedAt: L - DAY }],
    ['a Member', { memberId: AN_UNKNOWN_ID }],
    ['`resting`', { resting: true }],
  ])('E05-REQ-22: with %s too, it is validation_failed and saves nothing', async (_, extra) => {
    const { phone, path } = await setUp();
    const before = await game();

    const sent = await phone.post(path, { commandId: newCommandId(), ...extra });

    await expectEnvelope(sent, 422, 'validation_failed');
    expect(await game()).toEqual(before);
  });

  it('E05-REQ-03, E05-REQ-08: the receipt has the request, the status and the answer', async () => {
    const { phone, kid, pet } = await setUp();
    const commandId = newCommandId();

    const { body } = await success(await send(phone, pet.id, commandId));

    const [receipt, ...others] = await rows('command_receipts');
    expect(others).toEqual([]);
    expect(receipt).toMatchObject({
      member_id: kid.id,
      command_id: commandId,
      request_hash: await sha256(`${action}\n${pet.id}\n${JSON.stringify({ commandId })}`),
      status: 200,
      created_at: L,
    });
    expect(JSON.parse(String(receipt?.response))).toEqual(body);
  });

  it('E05-REQ-22: sent again a day later, it gets the saved answer and does nothing', async () => {
    const { phone, pet } = await setUp();
    const commandId = newCommandId();
    const first = await success(await send(phone, pet.id, commandId));
    const before = await game();
    phone.app.clock.advance(DAY);

    const again = await answer(await send(phone, pet.id, commandId));

    expect(again).toEqual(first);
    expect(await game()).toEqual(before);
  });

  it('E05-REQ-22: sent again once the other one has undone it, it does not do it twice', async () => {
    const { phone, pet } = await setUp();
    const commandId = newCommandId();
    const first = await success(await send(phone, pet.id, commandId));
    const undo = send === sendToRest ? bringHome : sendToRest;
    await success(await undo(phone, pet.id));

    expect(await answer(await send(phone, pet.id, commandId))).toEqual(first);

    expect((await stored(pet.id)).resting).toBe(1 - after.resting);
  });

  it('E05-REQ-22: the same commandId for another one, or another route, is not valid', async () => {
    const { phone, kid, pet } = await setUp();
    const commandId = newCommandId();
    await success(await send(phone, pet.id, commandId));
    const others = [await seedAdult(kid.id), await seedResting(kid.id)];
    const before = await game();

    for (const { id } of others) {
      await expectInvalid(await send(phone, id, commandId), ['commandId']);
    }
    const undo = send === sendToRest ? bringHome : sendToRest;
    await expectInvalid(await undo(phone, pet.id, commandId), ['commandId']);

    expect(await game()).toEqual(before);
  });

  it('E05-REQ-22: a refusal saves no receipt, and the same request is judged again', async () => {
    const { phone, pet } = await setUp();
    const commandId = newCommandId();
    const { resting, rested_at } = pet;
    // As it will be once it is done: there is nothing to do.
    await update('carogotchis', pet.id, {
      resting: after.resting,
      rested_at: after.resting ? L : null,
    });
    await expectEnvelope(await send(phone, pet.id, commandId), 409, 'state_changed');
    expect(await rows('command_receipts')).toEqual([]);
    expect(await rows('daily_usage')).toEqual([]);
    await update('carogotchis', pet.id, { resting, rested_at });

    await success(await send(phone, pet.id, commandId));

    expect(await stored(pet.id)).toMatchObject(after);
  });

  it('E05-REQ-22: the saved answer is not for a session that is over or whose PIN is temporary', async () => {
    const { phone, kid, session, pet } = await setUp();
    const commandId = newCommandId();
    await success(await send(phone, pet.id, commandId));

    await update('members', kid.id, { pin_temporary: 1 });
    await expectEnvelope(await send(phone, pet.id, commandId), 403, 'forbidden');
    await update('members', kid.id, { pin_temporary: 0 });
    await update('sessions', session.id, { last_used_at: L - 91 * DAY });
    await expectEnvelope(await send(phone, pet.id, commandId), 401, 'unauthenticated');
  });

  it('E05-REQ-12: nor for one who has been retired', async () => {
    const { world, phone, kid, pet } = await setUp();
    const commandId = newCommandId();
    await success(await send(phone, pet.id, commandId));
    await retiredByAdmin(world, kid.id);

    await expectEnvelope(await send(phone, pet.id, commandId), 401, 'unauthenticated');
  });

  it('D-E05-21: the 400th command of the day is accepted and counted', async () => {
    const { phone, kid, pet } = await setUp();
    await seedUsage(kid.id, DAILY_MAX - 1);

    await success(await send(phone, pet.id));

    expect((await usageOf(kid.id)).map(({ count }) => count)).toEqual([DAILY_MAX]);
  });

  it('D-E05-21: the next one is daily_limit_reached and saves nothing, until the next day', async () => {
    const { phone, kid, pet } = await setUp();
    await seedUsage(kid.id, DAILY_MAX);
    const before = await game();

    await expectEnvelope(await send(phone, pet.id), 409, 'daily_limit_reached');

    expect(await game()).toEqual(before);
    phone.app.clock.advance(startOfClanDay('2026-01-16') - L);
    await success(await send(phone, pet.id));
    expect(await stored(pet.id)).toMatchObject(after);
  });

  it('D-E05-21: at the limit, a repetition still gets its saved answer', async () => {
    const { phone, kid, pet } = await setUp();
    await seedUsage(kid.id, DAILY_MAX - 1);
    const commandId = newCommandId();
    const first = await success(await send(phone, pet.id, commandId));

    expect(await answer(await send(phone, pet.id, commandId))).toEqual(first);
  });
});
