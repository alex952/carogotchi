/** A baby that is ready grows into an adult (story 2.4). */
import { carogotchiViewSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  answer,
  everything,
  expectStateChanged,
  listed,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import { factLines, factTypes, MINUTE, NEGLECT } from '../support/care';
import {
  EMPTY,
  evolve,
  facts,
  MINUTES_TO_GROW,
  newCommandId,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { seedRoles } from '../support/families';
import { rows } from '../support/inspect';
import { AN_UNKNOWN_ID } from '../support/world';
import { pet as petOf, phoneFor, type Roles } from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});

const mine = async (phone: Awaited<ReturnType<typeof phoneFor>>['phone']) =>
  (await listed(phone)).carogotchis[0];

describe('ready to grow', () => {
  it('E02-REQ-94: with 4319 minutes it is not ready, and with 4320 it is, still a baby', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id, { growth_minutes: MINUTES_TO_GROW - 1 });

    expect(await mine(phone)).toMatchObject({ stage: 'baby', evolveReady: false });

    phone.app.clock.advance(MINUTE);

    expect(await mine(phone)).toMatchObject({ stage: 'baby', evolveReady: true });
    expect(await stored(baby.id), 'reading saves nothing').toMatchObject({
      stage: 'baby',
      growth_minutes: MINUTES_TO_GROW - 1,
      evolved_at: null,
      version: 1,
    });
  });

  it('E02-REQ-96: «evolve» with 4319 minutes reads not_ready and saves nothing', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id, { growth_minutes: MINUTES_TO_GROW - 1 });
    const before = await everything();

    await expectStateChanged(await evolve(phone, baby.id), 'not_ready');

    expect(await everything()).toEqual(before);
  });

  it('E02-REQ-95: the minute that is still to be saved counts', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id, { growth_minutes: MINUTES_TO_GROW - 1 });
    phone.app.clock.advance(MINUTE);

    expect((await petOf(await evolve(phone, baby.id))).carogotchi.stage).toBe('adult');
  });

  it.each(['egg', 'adult'] as const)(
    'E02-REQ-96: «evolve» on an %s reads not_baby and saves nothing',
    async (stage) => {
      const { phone } = await phoneFor(world, 'kid');
      const found = await seedCarogotchi(world.kid.id, { stage });
      const before = await everything();

      await expectStateChanged(await evolve(phone, found.id), 'not_baby');

      expect(await everything()).toEqual(before);
    },
  );
});

describe('evolving', () => {
  it('E02-REQ-95: saves the adult with `evolved_at`, one use, one receipt and one fact', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    phone.app.clock.advance(30_000);

    const body = await petOf(await evolve(phone, baby.id));

    expect(body.serverNow).toBe(TEST_NOW + 30_000);
    expect(body.carogotchi).toMatchObject({
      id: baby.id,
      stage: 'adult',
      name: 'Brote',
      evolveReady: false,
      version: 2,
    });
    expect(body.carogotchi.actions).toBeDefined();
    expect(await stored(baby.id)).toEqual({
      ...baby,
      stage: 'adult',
      evolved_at: TEST_NOW + 30_000,
      version: 2,
    });
    expect(await factLines()).toEqual([
      {
        type: 'carogotchi.evolved',
        actor: world.kid.id,
        at: TEST_NOW + 30_000,
        recorded: TEST_NOW + 30_000,
        payload: {},
      },
    ]);
    expect((await usageOf(world.kid.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await rows('security_events')).toEqual([]);
  });

  it('E02-REQ-95: the same commandId answers the same and counts once', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    const commandId = newCommandId();

    const first = await success(await evolve(phone, baby.id, commandId));
    phone.app.clock.advance(MINUTE);

    expect(await answer(await evolve(phone, baby.id, commandId))).toEqual(first);
    expect(await factTypes()).toEqual(['carogotchi.evolved']);
    expect((await usageOf(world.kid.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-96: a second «evolve» with another commandId reads not_baby', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    await success(await evolve(phone, baby.id));
    const before = await everything();

    await expectStateChanged(await evolve(phone, baby.id), 'not_baby');

    expect(await everything()).toEqual(before);
  });

  it.each([
    ['well', {}],
    ['sad', { food: 1000, wellbeing: 'sad' as const, sad_since: TEST_NOW }],
    ['sick', { ...EMPTY, wellbeing: 'sick' as const }],
    ['asleep', { asleep: 1 as const, energy: 3000 }],
  ])(
    'E02-REQ-95: accepted while %s, with stats, sleep and wellbeing as they were',
    async (_, seed) => {
      const { phone } = await phoneFor(world, 'kid');
      const baby = await seedGrownBaby(world.kid.id, seed);

      const body = await petOf(await evolve(phone, baby.id));

      expect(body.carogotchi).toMatchObject({
        stage: 'adult',
        asleep: baby.asleep === 1,
        wellbeing: baby.wellbeing,
        stats: {
          food: baby.food,
          hygiene: baby.hygiene,
          happiness: baby.happiness,
          energy: baby.energy,
        },
      });
      expect(await stored(baby.id)).toEqual({
        ...baby,
        stage: 'adult',
        evolved_at: TEST_NOW,
        version: 2,
      });
    },
  );

  it('E02-REQ-95: saves the pending transitions first, without an author', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    phone.app.clock.advance(3360 * MINUTE);

    await success(await evolve(phone, baby.id));

    const now = TEST_NOW + 3360 * MINUTE;
    expect(await factLines()).toMatchObject([
      { type: 'carogotchi.became_sad', actor: null, at: NEGLECT.sad(TEST_NOW).occurredAt },
      { type: 'carogotchi.became_sick', actor: null, at: NEGLECT.sick(TEST_NOW).occurredAt },
      { type: 'carogotchi.evolved', actor: world.kid.id, at: now, payload: {} },
    ]);
    expect((await facts()).at(-1)).not.toHaveProperty('payload.origin');
    expect(await stored(baby.id)).toMatchObject({
      stage: 'adult',
      wellbeing: 'sick',
      food: 0,
      hygiene: 480,
      happiness: 0,
      energy: 480,
      // It has no upper limit: the minutes that it was still well count too.
      growth_minutes: MINUTES_TO_GROW + 1919,
      last_updated_at: now,
      evolved_at: now,
    });
  });

  it('E02-REQ-105: the minutes before have the rates of a baby and those after, of an adult', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    phone.app.clock.advance(100 * MINUTE);

    const body = await petOf(await evolve(phone, baby.id));

    expect(body.carogotchi.stats).toEqual({
      food: 6900,
      hygiene: 7000,
      happiness: 6900,
      energy: 7000,
    });

    phone.app.clock.advance(100 * MINUTE);

    expect((await mine(phone))?.stats).toEqual({
      food: 6700,
      hygiene: 6800,
      happiness: 6700,
      energy: 6800,
    });
  });

  it('E02-REQ-105: the seconds left over count for the first adult minute', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    phone.app.clock.advance(1.5 * MINUTE);

    await success(await evolve(phone, baby.id));

    expect(await stored(baby.id)).toMatchObject({
      food: 7197,
      last_updated_at: TEST_NOW + MINUTE,
      evolved_at: TEST_NOW + 1.5 * MINUTE,
    });
    phone.app.clock.advance(0.5 * MINUTE);
    expect((await mine(phone))?.stats.food).toBe(7195);
  });

  it('E02-REQ-95: the view follows the schema of the contracts', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);

    const { body } = await success(await evolve(phone, baby.id));

    expect(carogotchiViewSchema.parse(body.carogotchi)).toMatchObject({ egg: null });
  });
});

describe('who may', () => {
  it.each(['tutor', 'admin', 'other', 'otherTutor'] as const)(
    'E02-REQ-95: %s cannot make the baby of the kid grow (INV-7)',
    async (who) => {
      const { phone } = await phoneFor(world, who);
      const baby = await seedGrownBaby(world.kid.id);
      const before = await everything();

      await expectEnvelope(await evolve(phone, baby.id), 403, 'forbidden');

      expect(await everything()).toEqual(before);
    },
  );

  it.each(['tutor', 'admin'] as const)(
    'E02-REQ-95: %s needs no recent PIN to make their own grow',
    async (who) => {
      const { phone } = await phoneFor(world, who, 'stale');
      const baby = await seedGrownBaby(world[who].id);

      expect((await petOf(await evolve(phone, baby.id))).carogotchi.stage).toBe('adult');
    },
  );

  it.each([
    ['an unknown id', AN_UNKNOWN_ID],
    ['a malformed id', 'nope'],
  ])('E02-REQ-95: %s is not_found', async (_, id) => {
    const { phone } = await phoneFor(world, 'kid');

    await expectEnvelope(await evolve(phone, id), 404, 'not_found');
  });

  it('E02-REQ-95: the baby of a retired Member is not_found', async () => {
    const { phone } = await phoneFor(world, 'other');
    const baby = await seedGrownBaby(world.retired.id);

    await expectEnvelope(await evolve(phone, baby.id), 404, 'not_found');
  });

  it('E02-REQ-95: a key that is not of the request is refused', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    const before = await everything();

    const response = await phone.post(`/api/carogotchis/${baby.id}/evolve`, {
      commandId: newCommandId(),
      stage: 'adult',
    });

    await expectEnvelope(response, 422, 'validation_failed');
    expect(await everything()).toEqual(before);
  });
});
