/** The races of the design (1, 2, 9, 12, 13) and the guard that fails in every attempt. */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { answer, expectStateChanged, gameRows, usageOf } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  ACTIONS,
  factLines,
  factTypes,
  idsOf,
  kidWithBaby,
  MINUTE,
  NEGLECT,
} from '../support/care';
import { DAILY_MAX, newCommandId, seedUsage, takeCare } from '../support/carogotchis';
import { TEST_NOW, TestClock } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows, update } from '../support/inspect';
import { clanDay } from '../support/seams';
import { hookedStore } from '../support/store-hooks';

beforeEach(resetDatabase);

/** A second device of the same Member, `ahead` milliseconds later. */
function other(phone: Browser, ahead = 1000) {
  const clock = new TestClock();
  clock.advance(ahead);
  return sameBrowser(phone, { clock });
}

/** The same phone, whose command finds that `before` has happened after its read. */
function overtaken(phone: Browser, before: () => Promise<unknown>) {
  const hooked = hookedStore({ before });
  return { ...hooked, phone: sameBrowser(phone, { store: hooked.store }) };
}

const statuses = (...responses: Response[]) => responses.map(({ status }) => status).sort();

describe('two cares at once', () => {
  it('E02-REQ-76, E02-REQ-80: two feeds both count', async () => {
    const { phone, pet, stored, kid } = await kidWithBaby({ food: 2000 });

    const answers = await Promise.all([
      takeCare(phone, pet.id, 'feed'),
      takeCare(phone, pet.id, 'feed'),
    ]);

    expect(statuses(...answers)).toEqual([200, 200]);
    expect(await stored()).toMatchObject({ food: 7200, version: 3 });
    expect(await factTypes()).toEqual(['care.performed', 'care.performed']);
    expect((await usageOf(kid.id))[0]?.count).toBe(2);
  });

  it('E02-REQ-76: a feed that another overtakes is judged again on the new state', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 2000 });
    const slow = overtaken(phone, () => takeCare(other(phone), pet.id, 'feed'));

    const response = await takeCare(slow.phone, pet.id, 'feed');

    expect(response.status).toBe(200);
    expect(slow.guardedBatches()).toBe(2);
    expect((await stored()).food).toBe(7200);
  });

  it('E02-REQ-76: with one segment to spare, the second feed reads not_needed', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 5000 });
    const slow = overtaken(phone, () => takeCare(other(phone), pet.id, 'feed'));

    await expectStateChanged(await takeCare(slow.phone, pet.id, 'feed'), 'not_needed');

    expect(await stored()).toMatchObject({ food: 7200, version: 2 });
    expect(await factTypes()).toEqual(['care.performed']);
  });

  it('E02-REQ-76: a feed that a «sleep» overtakes reads asleep', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 2000, energy: 3000 });
    const slow = overtaken(phone, () => takeCare(other(phone), pet.id, 'sleep'));

    await expectStateChanged(await takeCare(slow.phone, pet.id, 'feed'), 'asleep');

    expect(await stored()).toMatchObject({ food: 2000, asleep: 1 });
  });

  it('E02-REQ-76: a heal that another overtakes reads not_sick', async () => {
    const { phone, pet } = await kidWithBaby({ food: 0, wellbeing: 'sick' });
    const slow = overtaken(phone, () => takeCare(other(phone), pet.id, 'heal'));

    await expectStateChanged(await takeCare(slow.phone, pet.id, 'heal'), 'not_sick');

    expect(await factTypes()).toEqual(['care.performed', 'carogotchi.recovered']);
  });

  it('E02-REQ-76: two heals at once leave one recovery', async () => {
    const { phone, pet } = await kidWithBaby({ food: 0, wellbeing: 'sick' });

    const answers = await Promise.all([
      takeCare(phone, pet.id, 'heal'),
      takeCare(phone, pet.id, 'heal'),
    ]);

    expect(statuses(...answers)).toEqual([200, 409]);
    expect(await factTypes()).toEqual(['care.performed', 'carogotchi.recovered']);
  });
});

describe('the use of the day goes from 399 to 400 before the batch', () => {
  it.each(ACTIONS)(
    'E02-REQ-138: «%s» reads daily_limit_reached and saves nothing',
    async (action, seed) => {
      const { phone, pet, kid } = await kidWithBaby(seed);
      await seedUsage(kid.id, DAILY_MAX - 1);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
        before = await gameRows();
      });

      await expectEnvelope(await takeCare(slow.phone, pet.id, action), 409, 'daily_limit_reached');

      expect(before).toBeDefined();
      expect(await gameRows()).toEqual(before);
    },
  );
});

describe('the same commandId twice', () => {
  it('E02-REQ-76: at once, one effect and two equal answers', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 0, wellbeing: 'sick' });
    const commandId = newCommandId();

    const [one, two] = await Promise.all([
      takeCare(phone, pet.id, 'feed', commandId),
      takeCare(phone, pet.id, 'feed', commandId),
    ]);

    const first = await answer(one);
    expect(first.status).toBe(200);
    expect(await answer(two)).toEqual(first);
    expect((await stored()).food).toBe(2880);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E02-REQ-76: overtaken by its twin, answers what the twin saved', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 2000 });
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(phone, async () => {
      twin = await answer(await takeCare(other(phone), pet.id, 'feed', commandId));
    });

    const response = await answer(await takeCare(slow.phone, pet.id, 'feed', commandId));

    expect(twin?.status).toBe(200);
    expect(response).toEqual(twin);
    expect((await stored()).food).toBe(4880);
  });
});

describe('a clock behind what is stored', () => {
  const AHEAD = TEST_NOW + 10 * MINUTE;

  it('E02-REQ-80: applies to what is stored, never goes back and dates the facts there', async () => {
    const { accept, stored } = await kidWithBaby({
      food: 0,
      wellbeing: 'sick',
      last_updated_at: AHEAD,
    });

    const body = await accept('heal');

    expect(body.transitions).toEqual([
      { type: 'carogotchi.recovered', occurredAt: AHEAD, by: 'owner' },
    ]);
    expect(await stored()).toMatchObject({ food: 2880, hygiene: 7200, last_updated_at: AHEAD });
    expect(await factLines()).toMatchObject([
      { type: 'care.performed', at: AHEAD, recorded: TEST_NOW },
      { type: 'carogotchi.recovered', at: AHEAD, recorded: TEST_NOW },
    ]);
  });

  it('E02-REQ-80: a slow request with an older clock does not undo the newer one', async () => {
    const { phone, pet, stored } = await kidWithBaby({ food: 2000, hygiene: 1000 });
    const slow = overtaken(phone, () => takeCare(other(phone, 5 * MINUTE), pet.id, 'clean'));

    const response = await takeCare(slow.phone, pet.id, 'feed');

    expect(response.status).toBe(200);
    expect(await stored()).toMatchObject({
      food: 4865,
      last_updated_at: TEST_NOW + 5 * MINUTE,
      version: 3,
    });
  });
});

describe('the guard that fails every time', () => {
  it('E02-REQ-80: a fact already holds the id of a pending transition: conflict, nothing saved', async () => {
    const { phone, pet } = await kidWithBaby();
    const [taken] = idsOf(pet.id, [NEGLECT.sad(TEST_NOW)]);
    await testEnv.DB.prepare(
      'INSERT INTO activity (seq, id, type, clan_day, occurred_at, recorded_at, payload) ' +
        "VALUES (1, ?, 'carogotchi.became_sad', ?, ?, ?, '{}')",
    )
      .bind(taken, clanDay(TEST_NOW), TEST_NOW, TEST_NOW)
      .run();
    const before = await gameRows();
    const hooked = hookedStore({ once: false });
    const clock = new TestClock();
    clock.advance(3360 * MINUTE);
    const late = sameBrowser(phone, { store: hooked.store, clock });

    await expectEnvelope(await takeCare(late, pet.id, 'feed'), 409, 'conflict');

    expect(hooked.guardedBatches()).toBe(3);
    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-78: three lost guards read conflict, and the same commandId works afterwards', async () => {
    const { phone, pet, stored, kid } = await kidWithBaby({ food: 2000 });
    let version = 1;
    const hooked = hookedStore({
      once: false,
      before: async () => {
        version += 1;
        await update('carogotchis', pet.id, { version });
      },
    });
    const commandId = newCommandId();
    const slow = sameBrowser(phone, { store: hooked.store });

    await expectEnvelope(await takeCare(slow, pet.id, 'feed', commandId), 409, 'conflict');
    expect(hooked.guardedBatches()).toBe(3);
    expect(await stored()).toMatchObject({ food: 2000 });
    expect(await rows('command_receipts')).toEqual([]);
    expect(await factTypes()).toEqual([]);

    expect((await takeCare(phone, pet.id, 'feed', commandId)).status).toBe(200);
    expect((await stored()).food).toBe(4880);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
  });
});
