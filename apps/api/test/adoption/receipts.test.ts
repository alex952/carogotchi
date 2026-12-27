/** Each intention of a person has one effect, however many times it arrives (AD-41). */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  adopted,
  answer,
  expectStateChanged,
  gameRows,
  kidAtHome,
  success,
} from '../support/adoption';
import { newBrowser } from '../support/browser';
import {
  adopt,
  hatch,
  newCommandId,
  seedCarogotchi,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { rows, sha256, snapshotExceptRenewal, update } from '../support/inspect';
import { DAY, withSession } from '../support/world';

beforeEach(resetDatabase);

/** The canonical request of CONTRACTS-2.2.md: action, id of the route and body, keys in order. */
const requestHash = (action: string, id: string, body: Record<string, string>) =>
  sha256(`${action}\n${id}\n${JSON.stringify(body, Object.keys(body).sort())}`);

async function onlyReceipt() {
  const found = await rows('command_receipts');
  expect(found).toHaveLength(1);
  return found[0] as Record<string, string | number>;
}

type Kid = Awaited<ReturnType<typeof kidAtHome>>;

/** Each command, ready to be accepted, and how to send it with a `commandId`. */
const COMMANDS = [
  {
    name: 'adopt',
    action: 'carogotchi.adopt',
    status: 201,
    async ready({ phone, kid }: Kid) {
      return {
        id: '',
        body: { memberId: kid.id },
        send: (commandId: string) => adopt(phone, commandId),
      };
    },
  },
  {
    name: 'warm',
    action: 'carogotchi.care',
    status: 200,
    async ready({ phone, kid }: Kid) {
      const { id } = await seedCarogotchi(kid.id);
      return {
        id,
        body: { action: 'warm' },
        send: (commandId: string) => takeCare(phone, id, 'warm', commandId),
      };
    },
  },
  {
    name: 'hatch',
    action: 'carogotchi.hatch',
    status: 200,
    async ready({ phone, kid }: Kid) {
      const { id } = await seedReadyEgg(kid.id);
      return {
        id,
        body: { name: 'Brote' },
        send: (commandId: string) => hatch(phone, id, 'Brote', commandId),
      };
    },
  },
];

describe.each(COMMANDS)('the receipt of «$name»', ({ action, status, ready }) => {
  it('E02-REQ-32: is saved with the hash of the request, the status and the body', async () => {
    const context = await kidAtHome();
    const { id, body, send } = await ready(context);
    const commandId = newCommandId();

    const response = await success(await send(commandId), status);

    const receipt = await onlyReceipt();
    expect(receipt).toMatchObject({
      member_id: context.kid.id,
      command_id: commandId,
      request_hash: await requestHash(action, id, { commandId, ...body } as never),
      status,
      created_at: TEST_NOW,
    });
    expect(JSON.parse(String(receipt.response))).toEqual(response.body);
  });

  it('E02-REQ-33, E02-REQ-52: the same request again answers the saved one and does nothing', async () => {
    const context = await kidAtHome();
    const { send } = await ready(context);
    const commandId = newCommandId();
    const first = await success(await send(commandId), status);
    const before = await snapshotExceptRenewal();
    context.phone.app.clock.advance(DAY);

    const again = await answer(await send(commandId));

    expect(again).toEqual(first);
    expect(again.body.serverNow).toBe(TEST_NOW);
    const after = await snapshotExceptRenewal();
    for (const table of ['sessions', 'device_passes', 'device_pass_members']) {
      delete before[table];
      delete after[table];
    }
    expect(after).toEqual(before);
  });
});

describe('the same commandId with another request', () => {
  it('E02-REQ-34: another action of the same Carogotchi is not valid', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    const commandId = newCommandId();
    await success(await takeCare(phone, egg.id, 'warm', commandId));
    const before = await gameRows();

    await expectInvalid(await takeCare(phone, egg.id, 'feed', commandId), ['commandId']);

    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-34: another name is not valid', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    const commandId = newCommandId();
    await success(await hatch(phone, egg.id, 'Brote', commandId));

    await expectInvalid(await hatch(phone, egg.id, 'Otro', commandId), ['commandId']);
  });

  it('E02-REQ-34: another Carogotchi with the same body is not valid', async () => {
    const { phone, kid } = await kidAtHome();
    const [one, two] = [await seedCarogotchi(kid.id), await seedCarogotchi(kid.id)];
    const commandId = newCommandId();
    await success(await takeCare(phone, one.id, 'warm', commandId));

    await expectInvalid(await takeCare(phone, two.id, 'warm', commandId), ['commandId']);
  });

  it('E02-REQ-34: another route is not valid', async () => {
    const { phone } = await kidAtHome();
    const commandId = newCommandId();
    const { carogotchi } = await adopted(await adopt(phone, commandId));

    await expectInvalid(await takeCare(phone, carogotchi.id, 'warm', commandId), ['commandId']);
  });

  it('E02-REQ-33: a name that differs only in what is normalised is the same request', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    const commandId = newCommandId();
    const first = await success(await hatch(phone, egg.id, 'Brote Azul', commandId));

    const again = await answer(await hatch(phone, egg.id, '  Brote   Azul ', commandId));

    expect(again).toEqual(first);
    expect((await onlyReceipt()).request_hash).toBe(
      await requestHash('carogotchi.hatch', egg.id, { commandId, name: 'Brote Azul' }),
    );
  });

  it('E02-REQ-32: the commandId is of one Member: another uses it for their own command', async () => {
    const { phone, world } = await kidAtHome();
    const other = newBrowser();
    await withSession(other, world.other, world.codeB.id);
    const commandId = newCommandId();

    const one = await adopted(await adopt(phone, commandId));
    const two = await adopted(await adopt(other, commandId));

    expect(two.carogotchi.id).not.toBe(one.carogotchi.id);
    expect(await rows('command_receipts')).toHaveLength(2);
  });
});

describe('a saved answer', () => {
  it('E02-REQ-33: comes back also after the Carogotchi has changed', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id, { warmth: 4 });
    const commandId = newCommandId();
    const warmed = await success(await takeCare(phone, egg.id, 'warm', commandId));
    await success(await hatch(phone, egg.id));

    expect(await answer(await takeCare(phone, egg.id, 'warm', commandId))).toEqual(warmed);
  });

  it('E02-REQ-33: is not given to a session with a temporary PIN', async () => {
    const { phone, kid } = await kidAtHome();
    const commandId = newCommandId();
    await adopted(await adopt(phone, commandId));
    await update('members', kid.id, { pin_temporary: 1 });

    expect((await answer(await adopt(phone, commandId))).status).toBe(403);
  });

  it('E02-REQ-33: is not given once the session is over', async () => {
    const { phone, session } = await kidAtHome();
    const commandId = newCommandId();
    await adopted(await adopt(phone, commandId));
    await update('sessions', session.id, { last_used_at: TEST_NOW - 91 * DAY });

    expect((await answer(await adopt(phone, commandId))).status).toBe(401);
  });
});

describe('a refusal', () => {
  it('E02-REQ-32: saves no receipt, and the same request is judged again', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    const commandId = newCommandId();

    await expectStateChanged(await takeCare(phone, egg.id, 'warm', commandId), 'not_needed');
    await expectStateChanged(await takeCare(phone, egg.id, 'warm', commandId), 'not_needed');
    expect(await rows('command_receipts')).toEqual([]);
    expect(await rows('daily_usage')).toEqual([]);

    await update('carogotchis', egg.id, { warmth: 4 });
    await success(await takeCare(phone, egg.id, 'warm', commandId));
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E02-REQ-32: a refused birth leaves its commandId free for another name', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    const commandId = newCommandId();
    await expectStateChanged(await hatch(phone, egg.id, 'Brote', commandId), 'not_ready');
    await update('carogotchis', egg.id, { warmth: 5 });

    await success(await hatch(phone, egg.id, 'Otro', commandId));
  });
});
