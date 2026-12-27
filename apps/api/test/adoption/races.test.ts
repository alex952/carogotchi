/**
 * The table of «Carreras» of the design. `hookedStore` places another command between the read of
 * one and its batch; `Promise.all` sends two at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser, setRole } from '../support/admin';
import {
  answer,
  expectStateChanged,
  factTypes,
  gameRows,
  kidAtHome,
  usageOf,
} from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import {
  adopt,
  DAILY_MAX,
  hatch,
  newCommandId,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TestClock } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { signInAs } from '../support/families';
import { rowById, rows, update } from '../support/inspect';
import { hookedStore } from '../support/store-hooks';

beforeEach(resetDatabase);

/** A world, the phone of the kid and, when `before` is given, that phone on a hooked store. */
async function kid() {
  const context = await kidAtHome();
  const during = (before: () => Promise<unknown>) => {
    const hooked = hookedStore({ before });
    return { ...hooked, phone: sameBrowser(context.phone, { store: hooked.store }) };
  };
  return { ...context, during };
}

/** A second device of the same Member, a second later, so that its answers can be told apart. */
function later(phone: Browser) {
  const clock = new TestClock();
  clock.advance(1000);
  return sameBrowser(phone, { clock });
}

const statuses = (...responses: Response[]) => responses.map(({ status }) => status).sort();

async function expectOneAdoption(memberId: string) {
  expect(await rows('carogotchis')).toHaveLength(1);
  expect(await rows('grants')).toHaveLength(1);
  expect(await factTypes()).toEqual(['egg.granted', 'carogotchi.adopted']);
  expect((await usageOf(memberId))[0]?.count).toBe(1);
  expect(await rows('command_receipts')).toHaveLength(1);
}

describe('two adoptions', () => {
  it('E02-REQ-38, E02-REQ-52: two devices at once get one egg', async () => {
    const { phone, kid: member } = await kid();

    const answers = await Promise.all([adopt(phone), adopt(later(phone))]);

    expect(statuses(...answers)).toEqual([201, 409]);
    await expectStateChanged(answers.find((a) => a.status === 409) as Response, 'already_adopted');
    await expectOneAdoption(member.id);
  });

  it('E02-REQ-38: the one that another overtakes reads already_adopted', async () => {
    const { phone, during, kid: member } = await kid();
    let other: Response | undefined;
    const slow = during(async () => {
      other = await adopt(later(phone));
    });

    const response = await adopt(slow.phone);

    expect(other?.status).toBe(201);
    await expectStateChanged(response, 'already_adopted');
    await expectOneAdoption(member.id);
  });
});

/** Each command ready to be accepted, and what it leaves. */
const COMMANDS = [
  ['adopt', 201, ['egg.granted', 'carogotchi.adopted']],
  ['warm', 200, ['care.performed']],
  ['hatch', 200, ['carogotchi.hatched']],
] as const;

async function prepare(name: 'adopt' | 'warm' | 'hatch', memberId: string) {
  const commandId = newCommandId();
  if (name === 'adopt') return (phone: Browser) => adopt(phone, commandId);
  const { id } = name === 'hatch' ? await seedReadyEgg(memberId) : await seedCarogotchi(memberId);
  if (name === 'hatch') return (phone: Browser) => hatch(phone, id, 'Brote', commandId);
  return (phone: Browser) => takeCare(phone, id, 'warm', commandId);
}

describe.each(COMMANDS)('the same «%s» delivered twice', (name, status, types) => {
  it('E02-REQ-33, E02-REQ-52: at once, one effect and two equal answers', async () => {
    const { phone, kid: member } = await kid();
    const send = await prepare(name, member.id);

    const [one, two] = await Promise.all([send(phone), send(phone)]);

    const first = await answer(one);
    expect(first.status).toBe(status);
    expect(await answer(two)).toEqual(first);
    expect(await factTypes()).toEqual(types);
    expect((await usageOf(member.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await rows('carogotchis')).toHaveLength(1);
  });

  it('E02-REQ-33: overtaken by its twin, answers what the twin saved', async () => {
    const { phone, during, kid: member } = await kid();
    const send = await prepare(name, member.id);
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = during(async () => {
      twin = await answer(await send(later(phone)));
    });

    const response = await answer(await send(slow.phone));

    expect(twin?.status).toBe(status);
    expect(response).toEqual(twin);
    expect(await factTypes()).toEqual(types);
    expect((await usageOf(member.id))[0]?.count).toBe(1);
  });
});

describe('a twin saved between the look for its receipt and the reading of the rule', () => {
  it.each([
    ['adopt', 0],
    ['warm', 0],
    ['hatch', 0],
    ['adopt', DAILY_MAX - 1],
    ['warm', DAILY_MAX - 1],
    ['hatch', DAILY_MAX - 1],
  ] as const)(
    'E02-REQ-33, E02-REQ-52: «%s» after %i uses answers what the twin saved',
    async (name, used) => {
      const { phone, kid: member } = await kid();
      const send = await prepare(name, member.id);
      if (used > 0) await seedUsage(member.id, used);
      let twin: Awaited<ReturnType<typeof answer>> | undefined;
      const { store } = hookedStore({
        looked: async () => {
          twin = await answer(await send(later(phone)));
        },
      });

      const response = await answer(await send(sameBrowser(phone, { store })));

      expect([200, 201]).toContain(twin?.status);
      expect(response).toEqual(twin);
      expect((await usageOf(member.id))[0]?.count).toBe(used + 1);
      expect(await rows('command_receipts')).toHaveLength(1);
    },
  );

  it('E02-REQ-34: another request with that commandId is not valid, whatever the rule says', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedReadyEgg(member.id);
    const commandId = newCommandId();
    const { store } = hookedStore({
      looked: () => hatch(later(phone), egg.id, 'Brote', commandId),
    });

    const response = await hatch(sameBrowser(phone, { store }), egg.id, 'Otro', commandId);

    await expectInvalid(response, ['commandId']);
    expect((await rowById('carogotchis', egg.id))?.name).toBe('Brote');
  });
});

describe('two cares and two births', () => {
  it.each([
    ['a cold egg', 0],
    ['an egg with two segments left', 3],
  ])('E02-REQ-40, E02-REQ-45: two warms on %s both count', async (_name, warmth) => {
    const { phone, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id, { warmth });

    const answers = await Promise.all([takeCare(phone, egg.id), takeCare(phone, egg.id)]);

    expect(statuses(...answers)).toEqual([200, 200]);
    expect(await rowById('carogotchis', egg.id)).toMatchObject({
      warmth: warmth + 2,
      version: 3,
    });
    expect(await factTypes()).toEqual(['care.performed', 'care.performed']);
    expect((await usageOf(member.id))[0]?.count).toBe(2);
  });

  it('E02-REQ-41: with one segment left, the second warm reads not_needed', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id, { warmth: 4 });

    const answers = await Promise.all([takeCare(phone, egg.id), takeCare(phone, egg.id)]);

    expect(statuses(...answers)).toEqual([200, 409]);
    await expectStateChanged(answers.find((a) => a.status === 409) as Response, 'not_needed');
    expect((await rowById('carogotchis', egg.id))?.warmth).toBe(5);
    expect(await factTypes()).toEqual(['care.performed']);
    expect((await usageOf(member.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-40: a warm that another overtakes is judged again with the new state', async () => {
    const { phone, during, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id);
    const slow = during(() => takeCare(later(phone), egg.id));

    const response = await takeCare(slow.phone, egg.id);

    expect(response.status).toBe(200);
    expect((await rowById('carogotchis', egg.id))?.warmth).toBe(2);
    expect(slow.guardedBatches()).toBe(2);
  });

  it('E02-REQ-44: two births at once leave one, and the other reads not_egg', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedReadyEgg(member.id);

    const answers = await Promise.all([
      hatch(phone, egg.id, 'Brote'),
      hatch(phone, egg.id, 'Otro'),
    ]);

    expect(statuses(...answers)).toEqual([200, 409]);
    await expectStateChanged(answers.find((a) => a.status === 409) as Response, 'not_egg');
    expect(await factTypes()).toEqual(['carogotchi.hatched']);
    expect((await usageOf(member.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-44: a birth that another overtakes reads not_egg and keeps its name', async () => {
    const { phone, during, kid: member } = await kid();
    const egg = await seedReadyEgg(member.id);
    const slow = during(() => hatch(later(phone), egg.id, 'Brote'));

    await expectStateChanged(await hatch(slow.phone, egg.id, 'Otro'), 'not_egg');

    expect((await rowById('carogotchis', egg.id))?.name).toBe('Brote');
  });

  it('E02-REQ-42: a birth is applied after a warm that arrives just before it', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id, { warmth: 4 });
    const { store } = hookedStore({ renewed: () => takeCare(later(phone), egg.id) });

    const response = await hatch(sameBrowser(phone, { store }), egg.id);

    expect(response.status).toBe(200);
    expect(await factTypes()).toEqual(['care.performed', 'carogotchi.hatched']);
  });

  it('E02-REQ-42: a birth whose egg changed before its batch is applied on the new version', async () => {
    const { during, kid: member } = await kid();
    const egg = await seedReadyEgg(member.id);
    const slow = during(() => update('carogotchis', egg.id, { version: 7 }));

    const response = await hatch(slow.phone, egg.id);

    expect(response.status).toBe(200);
    expect(await rowById('carogotchis', egg.id)).toMatchObject({ stage: 'baby', version: 8 });
  });

  it('E02-REQ-41, E02-REQ-44: a warm and a birth at once on a full egg', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedReadyEgg(member.id);

    const [warm, birth] = await Promise.all([takeCare(phone, egg.id), hatch(phone, egg.id)]);

    expect(birth.status).toBe(200);
    // Race 14: whichever was read first, the meter was full or the egg was gone.
    const refusal = (await answer(warm)).body.error as { details: { reason: string } };
    expect(warm.status).toBe(409);
    expect(['not_needed', 'not_egg']).toContain(refusal.details.reason);
    expect(await factTypes()).toEqual(['carogotchi.hatched']);
  });

  it('E02-REQ-44: a warm that a birth overtakes reads not_egg', async () => {
    const { phone, during, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id, { warmth: 4 });
    const slow = during(async () => {
      await takeCare(later(phone), egg.id);
      await hatch(later(phone), egg.id);
    });

    await expectStateChanged(await takeCare(slow.phone, egg.id), 'not_egg');

    expect(await factTypes()).toEqual(['care.performed', 'carogotchi.hatched']);
  });
});

describe('the use of the day goes from 399 to 400', () => {
  it.each(['adopt', 'warm', 'hatch'] as const)(
    'E02-REQ-137: before the batch of «%s»: daily_limit_reached and nothing saved',
    async (name) => {
      const { during, kid: member } = await kid();
      const send = await prepare(name, member.id);
      await seedUsage(member.id, DAILY_MAX - 1);
      let before: unknown;
      const slow = during(async () => {
        await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
        before = await gameRows();
      });

      await expectEnvelope(await send(slow.phone), 409, 'daily_limit_reached');

      expect(before).toBeDefined();
      expect(await gameRows()).toEqual(before);
    },
  );

  it('E02-REQ-136, E02-REQ-137: of two warms at once, only one is the 400th', async () => {
    const { phone, kid: member } = await kid();
    const egg = await seedCarogotchi(member.id);
    await seedUsage(member.id, DAILY_MAX - 1);

    const answers = await Promise.all([takeCare(phone, egg.id), takeCare(phone, egg.id)]);

    expect(statuses(...answers)).toEqual([200, 409]);
    await expectEnvelope(
      answers.find((a) => a.status === 409) as Response,
      409,
      'daily_limit_reached',
    );
    expect((await usageOf(member.id))[0]?.count).toBe(DAILY_MAX);
    expect(await factTypes()).toEqual(['care.performed']);
  });
});

describe('against administration and retirement', () => {
  it.each(['warm', 'hatch'] as const)(
    'E02-REQ-46: «%s» saves nothing if the Carogotchi is of another by the time it is read',
    async (name) => {
      const { phone, world, kid: member } = await kid();
      const send = await prepare(name, member.id);
      const [pet] = await rows('carogotchis');
      const { store } = hookedStore({
        renewed: () =>
          update('carogotchis', String(pet?.id), { member_id: world.other.id, version: 2 }),
      });

      await expectEnvelope(await send(sameBrowser(phone, { store })), 403, 'forbidden');

      expect(await rows('activity')).toEqual([]);
      expect((await rows('carogotchis'))[0]).toMatchObject({ stage: 'egg', version: 2 });
    },
  );

  it('E02-REQ-37: a command of an administrator on the same Member and an adoption both apply', async () => {
    const { phone, world } = await kidAtHome();
    const admin = newBrowser();
    await signInAs(admin, world.admin, world.codeA.id);
    let adoption: Response | undefined;
    const { store } = hookedStore({
      before: async () => {
        adoption = await adopt(phone);
      },
    });

    const role = await setRole(sameBrowser(admin, { store }), world.kid.id, 'family_admin');

    expect(adoption?.status).toBe(201);
    expect(role.status).toBe(200);
    expect((await rowById('members', world.kid.id))?.role).toBe('family_admin');
    expect(await rows('grants')).toHaveLength(1);
  });

  it.each(['adopt', 'warm', 'hatch'] as const)(
    'E02-REQ-47: «%s» against the retirement of its owner saves nothing',
    async (name) => {
      const { during, kid: member } = await kid();
      const send = await prepare(name, member.id);
      let before: unknown;
      const slow = during(async () => {
        await update('members', member.id, {
          status: 'retired',
          pin_salt: null,
          pin_hmac: null,
          version: member.version + 1,
        });
        await testEnv.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(member.id).run();
        before = await gameRows();
      });

      await expectEnvelope(await send(slow.phone), 401, 'unauthenticated');

      expect(before).toBeDefined();
      expect(await gameRows()).toEqual(before);
    },
  );
});
