/** What `member.reactivate` gives back: example F of the design and «as if it had not happened». */
import { beforeEach, describe, expect, it } from 'vitest';
import { hatched, listed, stored, success } from '../support/adoption';
import { factLines, NEGLECT } from '../support/care';
import {
  evolve,
  facts,
  hatch,
  MINUTES_TO_GROW,
  seedAdoptionGrant,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedItemGrants,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { seedMember } from '../support/seed';
import { AWAY, DAY, MINUTE, reading, setUp, stats } from './setup';

beforeEach(resetDatabase);

const L = TEST_NOW;

describe('example F through the routes', () => {
  /** Retired at `L + 90 s` and reactivated ten days later. */
  async function exampleF(seed: Parameters<typeof seedBaby>[1] = {}) {
    const context = await setUp();
    const pet = await seedBaby(context.world.kid.id, seed);
    context.clock.advance(90_000);
    await context.retire();
    const saved = await stored(pet.id);
    context.clock.advance(AWAY);
    return { ...context, pet, saved };
  }

  it('E02-REQ-112, E02-REQ-122: retiring at L + 90 s applies one minute and keeps 30 s', async () => {
    const { saved } = await exampleF();

    expect(saved).toMatchObject({
      ...stats(7197, 7198, 7197, 7198),
      last_updated_at: L + MINUTE,
      growth_minutes: 1,
      version: 2,
    });
  });

  it('E02-REQ-118, E02-REQ-122: reactivating moves `last_updated_at` by Δ and nothing else', async () => {
    const { reactivate, pet, saved } = await exampleF();

    await reactivate();

    expect(await stored(pet.id)).toEqual({
      ...saved,
      last_updated_at: L + MINUTE + AWAY,
      version: 3,
    });
    expect(await facts()).toEqual([]);
  });

  it('E02-REQ-119, E02-REQ-122: 30 s later it has had one more minute, ten days apart', async () => {
    const { clock, reactivate, seen, pet } = await exampleF();
    await reactivate();
    const saved = await stored(pet.id);
    clock.advance(30_000);

    const { serverNow, carogotchis } = await seen();

    expect(serverNow).toBe(L + 2 * MINUTE + AWAY);
    expect(carogotchis).toMatchObject([
      { id: pet.id, stats: stats(7194, 7196, 7194, 7196), wellbeing: 'well', version: 3 },
    ]);
    expect(await stored(pet.id), 'reading saves nothing').toEqual(saved);
  });

  it('E02-REQ-119, E02-REQ-122: a command then saves two minutes of growth', async () => {
    const { clock, comeBack, pet } = await exampleF({ growth_minutes: MINUTES_TO_GROW - 2 });
    const phone = await comeBack();
    clock.advance(30_000);
    expect((await listed(phone)).carogotchis).toMatchObject([{ evolveReady: true }]);

    await success(await evolve(phone, pet.id));

    expect(await stored(pet.id)).toMatchObject({
      ...stats(7194, 7196, 7194, 7196),
      growth_minutes: MINUTES_TO_GROW,
      last_updated_at: L + 2 * MINUTE + AWAY,
    });
  });

  it('E02-REQ-118, E02-REQ-122: the `sad` variant moves `sad_since`, and it falls sick no earlier', async () => {
    const sadSince = L - 600 * MINUTE;
    const { clock, reactivate, seen, pet, saved } = await exampleF({
      food: 1000,
      wellbeing: 'sad',
      sad_since: sadSince,
    });
    expect(saved).toMatchObject({ ...stats(997, 7198, 7197, 7198), sad_since: sadSince });

    await reactivate();

    expect(await stored(pet.id)).toEqual({
      ...saved,
      sad_since: sadSince + AWAY,
      last_updated_at: L + MINUTE + AWAY,
      version: 3,
    });
    clock.advance(30_000);
    expect((await seen()).carogotchis).toMatchObject([
      { stats: stats(994, 7196, 7194, 7196), wellbeing: 'sad' },
    ]);
    const sickAt = L + 840 * MINUTE + AWAY;
    expect((await reading(pet.id, sickAt - MINUTE))?.pendingTransitions).toEqual([]);
    expect((await reading(pet.id, sickAt))?.pendingTransitions).toEqual([
      { type: 'carogotchi.became_sick', occurredAt: sickAt },
    ]);
    expect(await facts()).toEqual([]);
  });
});

it('E02-REQ-119: one retired and reactivated goes on like one that never left, Δ later', async () => {
  const { world, clock, retire, reactivate } = await setUp();
  const seed = { food: 4000, energy: 3000, asleep: 1 as const };
  const away = await seedBaby(world.kid.id, seed);
  const stayed = await seedBaby(world.other.id, seed);
  clock.advance(90_000);
  await retire();
  clock.advance(AWAY);
  await reactivate();

  for (const minutes of [2, 700, 1920, 3360, 6000]) {
    const at = L + minutes * MINUTE;
    const [one, control] = [await reading(away.id, at + AWAY), await reading(stayed.id, at)];

    expect(one?.carogotchi, `after ${minutes} minutes`).toMatchObject({
      stats: control?.carogotchi.stats,
      wellbeing: control?.carogotchi.wellbeing,
      evolveReady: control?.carogotchi.evolveReady,
    });
    expect(one?.pendingTransitions).toEqual(
      control?.pendingTransitions.map((t) => ({ ...t, occurredAt: t.occurredAt + AWAY })),
    );
  }
});

it('E02-REQ-119: the facts of a care after coming back have nothing dated while away', async () => {
  const { world, clock, retire, comeBack } = await setUp();
  const pet = await seedBaby(world.kid.id);
  await retire();
  clock.advance(AWAY);
  const phone = await comeBack();
  clock.advance(3360 * MINUTE);
  await seedItemGrants(world.kid.id, pet.id, clock.now());

  await success(await takeCare(phone, pet.id, 'feed'));

  const back = L + AWAY;
  expect((await factLines()).map(({ type, at }) => ({ type, at }))).toEqual([
    { type: 'carogotchi.became_sad', at: NEGLECT.sad(back).occurredAt },
    { type: 'carogotchi.became_sick', at: NEGLECT.sick(back).occurredAt },
    { type: 'care.performed', at: back + 3360 * MINUTE },
  ]);
});

it('E02-REQ-120, E02-REQ-118: what was ready is still ready, and can be confirmed', async () => {
  const { world, clock, retire, comeBack, seen } = await setUp();
  const egg = await seedReadyEgg(world.kid.id, { last_warmed_at: L - 5000 });
  const baby = await seedGrownBaby(world.kid.id, { created_at: L + 1, hatched_at: L - 1000 });
  const adult = await seedCarogotchi(world.kid.id, {
    stage: 'adult',
    created_at: L + 2,
    evolved_at: L - 2000,
  });
  await seedAdoptionGrant(world.kid.id, egg.id);
  await retire();
  clock.advance(AWAY);

  const phone = await comeBack();

  expect((await seen()).carogotchis).toMatchObject([
    { id: egg.id, hatchReady: true },
    { id: baby.id, evolveReady: true },
    { id: adult.id, stage: 'adult' },
  ]);
  const mine = await listed(phone);
  expect(mine.canAdopt, 'they had adopted').toBe(false);
  expect(mine.carogotchis).toMatchObject([
    { id: egg.id, hatchReady: true },
    { id: baby.id, evolveReady: true, name: 'Brote' },
    { id: adult.id },
  ]);
  expect(await stored(egg.id)).toMatchObject({
    last_warmed_at: L - 5000 + AWAY,
    created_at: L,
    version: 3,
  });
  expect(await stored(baby.id)).toMatchObject({ created_at: L + 1, hatched_at: L - 1000 });
  expect(await stored(adult.id)).toMatchObject({ evolved_at: L - 2000 });
  await hatched(await hatch(phone, egg.id));
  await success(await evolve(phone, baby.id));
});

it('E02-REQ-118: retiring and reactivating again adds each Δ', async () => {
  const { world, clock, retire, reactivate } = await setUp();
  const pet = await seedBaby(world.kid.id);
  clock.advance(90_000);
  await retire();
  clock.advance(AWAY);
  await reactivate();
  clock.advance(90_000);
  await retire();

  expect(await stored(pet.id)).toMatchObject({
    ...stats(7191, 7194, 7191, 7194),
    last_updated_at: L + 3 * MINUTE + AWAY,
    version: 4,
  });
  clock.advance(3 * DAY);
  await reactivate();
  expect(await stored(pet.id)).toMatchObject({
    ...stats(7191, 7194, 7191, 7194),
    last_updated_at: L + 3 * MINUTE + AWAY + 3 * DAY,
    version: 5,
  });
});

it('E02-REQ-113, E02-REQ-118: two times over at one instant, only `version` changes', async () => {
  const { world, clock, retire, reactivate } = await setUp();
  const pet = await seedBaby(world.kid.id, { last_warmed_at: L - 5000 });
  clock.advance(30_000);

  for (let time = 0; time < 2; time += 1) {
    await retire();
    await reactivate();
  }

  expect(await stored(pet.id)).toEqual({ ...pet, version: 5 });
});

it('E02-REQ-118: with a clock behind the retirement, Δ is 0', async () => {
  const { world, reactivate } = await setUp();
  const member = await seedMember(world.familyA.id, {
    name: 'Vera',
    retired: true,
    retiredAt: L + MINUTE,
  });
  const pet = await seedBaby(member.id);

  await reactivate(member.id);

  expect(await stored(pet.id)).toMatchObject({
    ...stats(7197, 7198, 7197, 7198),
    last_updated_at: L + MINUTE,
    version: 2,
  });
});

describe('a Member retired before this story, whose Carogotchis were never saved', () => {
  async function legacy() {
    const context = await setUp();
    const member = await seedMember(context.world.familyA.id, {
      name: 'Vera',
      retired: true,
      retiredAt: L,
    });
    context.clock.advance(AWAY);
    return { ...context, member };
  }

  it('E02-REQ-118, E02-REQ-119: is advanced to `retired_at` and then moved by Δ', async () => {
    const { reactivate, member } = await legacy();
    const full = await seedBaby(member.id);
    const neglected = await seedBaby(member.id, { last_updated_at: L - 3400 * MINUTE });

    await reactivate(member.id);

    expect(await stored(full.id)).toEqual({ ...full, last_updated_at: L + AWAY, version: 2 });
    expect(await stored(neglected.id)).toMatchObject({
      ...stats(0, 400, 0, 400),
      wellbeing: 'sick',
      last_updated_at: L + AWAY,
      version: 2,
    });
  });

  it('E02-REQ-119: saves the changes of before at their minute, recorded now', async () => {
    const { reactivate, member } = await legacy();
    const from = L - 2000 * MINUTE;
    const pet = await seedBaby(member.id, { last_updated_at: from });
    const sad = NEGLECT.sad(from);

    await reactivate(member.id);

    expect(await factLines()).toEqual([
      {
        type: sad.type,
        actor: null,
        at: sad.occurredAt,
        recorded: L + AWAY,
        payload: { stats: ['food', 'happiness'] },
      },
    ]);
    expect(await stored(pet.id)).toMatchObject({
      wellbeing: 'sad',
      sad_since: sad.occurredAt + AWAY,
    });
  });

  it('E02-REQ-119: one saved later than `retired_at` is only moved', async () => {
    const { reactivate, member } = await legacy();
    const later = await seedBaby(member.id, { last_updated_at: L + 5000 });

    await reactivate(member.id);

    expect(await stored(later.id)).toEqual({
      ...later,
      last_updated_at: L + 5000 + AWAY,
      version: 2,
    });
  });
});
