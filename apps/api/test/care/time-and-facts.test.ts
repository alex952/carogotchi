/** What time does before a care, the facts that a command saves and the limit of the day. */
import { beforeEach, describe, expect, it } from 'vitest';
import { answer, gameRows, listed, success, usageOf } from '../support/adoption';
import {
  ACTIONS,
  expectRefused,
  factLines,
  factTypes,
  idsOf,
  kidWithBaby,
  MINUTE,
  NEGLECT,
} from '../support/care';
import {
  DAILY_MAX,
  facts,
  seedBaby,
  seedItemGrants,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rows } from '../support/inspect';
import { clanDay } from '../support/seams';

beforeEach(resetDatabase);

describe('a day without a visit (example A)', () => {
  it('E02-REQ-79: after 1440 minutes it shows 2880/4320/2880/4320 and is well', async () => {
    const { phone, stored } = await kidWithBaby();
    phone.app.clock.advance(1440 * MINUTE);

    const [pet] = (await listed(phone)).carogotchis;

    expect(pet).toMatchObject({
      stats: { food: 2880, hygiene: 4320, happiness: 2880, energy: 4320 },
      meters: { food: 2, hygiene: 3, happiness: 2, energy: 3 },
      wellbeing: 'well',
      version: 1,
    });
    expect((await stored()).food, 'reading saves nothing').toBe(7200);
  });

  it('E02-REQ-61, E02-REQ-79: «feed» then applies to what the day has left', async () => {
    const { phone, accept, stored } = await kidWithBaby();
    phone.app.clock.advance(1440 * MINUTE);

    expect((await accept('feed')).carogotchi.stats).toEqual({
      food: 5760,
      hygiene: 4320,
      happiness: 2880,
      energy: 4320,
    });
    expect(await stored()).toMatchObject({ last_updated_at: TEST_NOW + 1440 * MINUTE });
  });
});

describe('56 hours of neglect saved by one command', () => {
  const NOW = TEST_NOW + 3360 * MINUTE;
  const SAD = NEGLECT.sad(TEST_NOW);
  const SICK = NEGLECT.sick(TEST_NOW);

  /** Two days later, with the items of that day already won. */
  async function neglected() {
    const context = await kidWithBaby();
    await seedItemGrants(context.kid.id, context.pet.id, NOW);
    context.phone.app.clock.advance(3360 * MINUTE);
    return context;
  }

  it('E02-REQ-74: «feed» saves became_sad and became_sick at their minute, without an author', async () => {
    const { accept, pet, kid } = await neglected();

    const body = await accept('feed');

    expect(body.transitions).toEqual([SAD, SICK]);
    expect(body.carogotchi).toMatchObject({ wellbeing: 'sick', stats: { food: 2880 } });
    expect(await factLines()).toEqual([
      {
        type: SAD.type,
        actor: null,
        at: SAD.occurredAt,
        recorded: NOW,
        payload: { stats: ['food', 'happiness'] },
      },
      { type: SICK.type, actor: null, at: SICK.occurredAt, recorded: NOW, payload: {} },
      {
        type: 'care.performed',
        actor: kid.id,
        at: NOW,
        recorded: NOW,
        payload: { action: 'feed' },
      },
    ]);
    const stored = await facts();
    expect(stored.slice(0, 2).map((fact) => (fact as { id?: string }).id)).toEqual(
      idsOf(pet.id, [SAD, SICK]),
    );
    expect(stored.map((fact) => (fact as { clan_day?: string }).clan_day)).toEqual(
      [SAD.occurredAt, SICK.occurredAt, NOW].map((at) => clanDay(at)),
    );
    expect(stored[0]).toMatchObject({ owner_member_id: kid.id, actor_family_id: null });
  });

  it('E02-REQ-71, E02-REQ-74: «heal» saves both, care.performed and recovered, in that order', async () => {
    const { accept } = await neglected();

    const body = await accept('heal');

    const recovered = { type: 'carogotchi.recovered', occurredAt: NOW, by: 'owner' };
    expect(body.transitions).toEqual([SAD, SICK, recovered]);
    expect(body.carogotchi).toMatchObject({
      wellbeing: 'well',
      stats: { food: 2880, hygiene: 2880, happiness: 2880, energy: 2880 },
    });
    expect(await factTypes()).toEqual([SAD.type, SICK.type, 'care.performed', recovered.type]);
  });

  it('E02-REQ-74: a later command does not save them again', async () => {
    const { accept } = await neglected();
    await accept('feed');

    expect((await accept('clean')).transitions).toEqual([]);
    expect(await factTypes()).toEqual([SAD.type, SICK.type, 'care.performed', 'care.performed']);
  });

  it('E02-REQ-74: a refusal saves nothing: they stay pending for the next command', async () => {
    const { send, accept } = await neglected();

    await expectRefused(() => send('play'), 'sick');

    expect((await accept('feed')).transitions).toEqual([SAD, SICK]);
  });
});

describe('the fact of a care', () => {
  it.each(ACTIONS.filter(([action]) => action !== 'wake'))(
    'E02-REQ-73: «%s» records care.performed of the owner with the action',
    async (action, seed) => {
      const { accept, kid } = await kidWithBaby(seed);

      await accept(action);

      expect((await factLines()).filter(({ type }) => type === 'care.performed')).toEqual([
        {
          type: 'care.performed',
          actor: kid.id,
          at: TEST_NOW,
          recorded: TEST_NOW,
          payload: { action },
        },
      ]);
    },
  );

  it('E02-REQ-73: «wake» records none, but counts and leaves its receipt', async () => {
    const { accept, kid } = await kidWithBaby({ asleep: 1 });

    await accept('wake');

    expect(await facts()).toEqual([]);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
  });
});

describe('the limit of the day', () => {
  it.each(ACTIONS)(
    'E02-REQ-138: «%s» after 400 commands reads daily_limit_reached and saves nothing',
    async (action, seed) => {
      const { send, kid } = await kidWithBaby(seed);
      await seedUsage(kid.id, DAILY_MAX);
      const before = await gameRows();

      await expectEnvelope(await send(action), 409, 'daily_limit_reached');

      expect(await gameRows()).toEqual(before);
    },
  );

  it.each(ACTIONS)(
    'E02-REQ-72, E02-REQ-138: «%s» is accepted as the 400th',
    async (action, seed) => {
      const { send, kid } = await kidWithBaby(seed);
      await seedUsage(kid.id, DAILY_MAX - 1);

      await success(await send(action));

      expect((await usageOf(kid.id))[0]?.count).toBe(DAILY_MAX);
    },
  );

  it('E02-REQ-138: at the limit, the pending transitions are not saved either', async () => {
    const { phone, send, kid } = await kidWithBaby();
    await seedUsage(kid.id, DAILY_MAX, TEST_NOW + 3360 * MINUTE);
    phone.app.clock.advance(3360 * MINUTE);
    const before = await gameRows();

    await expectEnvelope(await send('feed'), 409, 'daily_limit_reached');

    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-138: an action that the rules refuse reads its reason also then', async () => {
    const { send, kid } = await kidWithBaby();
    await seedUsage(kid.id, DAILY_MAX);

    await expectRefused(() => send('feed'), 'not_needed');
  });

  it('E02-REQ-138: a repetition still gets its saved answer', async () => {
    const { send, kid } = await kidWithBaby({ food: 2000 });
    await seedUsage(kid.id, DAILY_MAX - 1);
    const commandId = crypto.randomUUID();
    const first = await success(await send('feed', commandId));

    expect(await answer(await send('feed', commandId))).toEqual(first);
  });
});

describe('the Carogotchi of another', () => {
  it.each(ACTIONS)(
    'E02-REQ-81: «%s» on it reads forbidden and changes nothing',
    async (action, seed) => {
      const { phone, world } = await kidWithBaby();
      const hers = await seedBaby(world.other.id, seed);
      const before = await gameRows();

      await expectEnvelope(await takeCare(phone, hers.id, action), 403, 'forbidden');

      expect(await gameRows()).toEqual(before);
    },
  );
});
