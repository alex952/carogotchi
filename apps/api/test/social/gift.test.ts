/** `POST /api/carogotchis/{id}/gift`: what it does, answers and saves (R70, R71, R75 and R84 to R92). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  expectRefusal,
  FIVE_THOUSAND,
  kept,
  MINUTE,
  NOW,
  recorded,
  setUp,
  stats,
  tableOf,
} from '../collection/setup';
import { refusing } from '../items/setup';
import { answerOf } from '../support/admin';
import { cared, success } from '../support/adoption';
import { factLines, idsOf, NEGLECT } from '../support/care';
import {
  type CarogotchiSeed,
  FULL,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  MINUTES_TO_GROW,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { rowById, rows } from '../support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { clanDay, guards, LOG_KEYS } from '../support/seams';
import {
  FOODS,
  factsOfType,
  gifted,
  giftFacts,
  held,
  LIMITS,
  MEDICINES,
  NINE,
  pageOf,
  pagePath,
  seedAllItems,
  seedNeedy,
  seedSick,
  sendGift,
  TOYS,
} from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const petRow = async (id: string) => {
  const row = await rowById('carogotchis', id);
  if (!row) throw new Error('the Carogotchi is gone');
  return row;
};

/** The kid, with those items, and one of the other Family that is sick, with nothing left. */
async function neighbours(items: Record<string, number>, seed: CarogotchiSeed = {}) {
  const context = await setUp();
  const { kid, other } = context.world;
  const pet = await seedSick(other.id, seed);
  for (const [itemId, quantity] of Object.entries(items)) await seedStack(kid.id, itemId, quantity);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

/** Nobody has a streak, an item won nor an egg: what a gift adds of them would be seen. */
async function forgetPrizes({ world, pet }: Awaited<ReturnType<typeof neighbours>>) {
  for (const { id } of [world.kid, world.other]) {
    await forgetStreak(id);
    await forgetItemGrants(id);
  }
  await forgetEvolveEgg(pet.id);
}

/** The rows that a gift adds to those that there were, and the answer that is kept with them. */
async function added(before: Awaited<ReturnType<typeof kept>>, commandId: string, body: object) {
  const after = await kept();
  const [receipt, ...others] = after.receipts;
  expect(others).toEqual([]);
  expect(receipt).toMatchObject({ command_id: commandId, status: 200, created_at: NOW });
  expect(JSON.parse(String(receipt?.response))).toStrictEqual(body);
  return {
    after,
    // What every gift leaves alone: neither streak, egg, grant nor security event (R84, R87).
    rest: { ...before, activity: after.activity, receipts: [receipt] },
  };
}

const stack = (memberId: string, itemId: string, quantity: number, version: number) => ({
  member_id: memberId,
  item_id: itemId,
  quantity,
  version,
});

describe('what it answers and saves, column by column', () => {
  it('E06-REQ-62, E06-REQ-63, E06-REQ-69, E06-REQ-71, E06-REQ-72 (R70, R71, R88, R89): food', async () => {
    const context = await neighbours({ galleta: 2 }, { sick_help_count: 1 });
    const { world, pet, phone } = context;
    const { kid, other, familyA, familyB } = world;
    await forgetPrizes(context);
    await seedUsage(kid.id, 1, NOW, 'help');
    await seedUsage(kid.id, 2, NOW, 'emote');
    const before = await kept();
    const commandId = newCommandId();

    const { body } = await success(await sendGift(phone, pet.id, 'galleta', { commandId }));

    expect(body).toStrictEqual({
      serverNow: NOW,
      carogotchi: {
        id: pet.id,
        ownerId: other.id,
        speciesId: pet.species_id,
        stage: 'baby',
        name: pet.name,
        wellbeing: 'sick',
        asleep: false,
        stats: stats(2880, 0, 1440, 0),
        meters: stats(2, 0, 1, 0),
        egg: null,
        hatchReady: false,
        evolveReady: false,
        resting: false,
        version: 2,
      },
      transitions: [],
      interactions: {
        help: { used: 1, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 1, max: 1 },
        emote: { used: 2, max: 5 },
        date: { used: 0, max: 1 },
      },
      applied: true,
    });
    const { after, rest } = await added(before, commandId, body);
    expect(after).toEqual({
      ...rest,
      carogotchis: [{ ...pet, food: 2880, happiness: 1440, version: 2 }],
      stacks: [stack(kid.id, 'galleta', 1, 2)],
      usage: expect.arrayContaining([
        ...before.usage,
        { member_id: kid.id, usage_type: 'gift', clan_day: clanDay(NOW), count: 1 },
      ]),
    });
    expect(after.usage).toHaveLength(before.usage.length + 1);
    expect(after.activity, 'and neither `care.performed` nor `item.used`').toEqual([
      {
        seq: expect.any(Number),
        id: expect.stringMatching(UUID_V4),
        type: 'interaction.gift',
        actor_member_id: kid.id,
        actor_family_id: familyA.id,
        carogotchi_id: pet.id,
        other_carogotchi_id: null,
        owner_member_id: other.id,
        owner_family_id: familyB.id,
        origin: null,
        clan_day: clanDay(NOW),
        occurred_at: NOW,
        recorded_at: NOW,
        payload: { itemId: 'galleta', applied: true },
      },
    ]);
  });

  it('E06-REQ-64, E06-REQ-69, E06-REQ-71, E06-REQ-72 (R88 to R90): a medicine, to one that sleeps', async () => {
    const context = await neighbours(
      { tirita: 1 },
      { hygiene: 5000, sick_help_count: 2, asleep: 1, growth_minutes: 77 },
    );
    const { world, pet, phone } = context;
    const { kid, other, familyA, familyB } = world;
    await forgetPrizes(context);
    const before = await kept();
    const commandId = newCommandId();

    const { body } = await success(await sendGift(phone, pet.id, 'tirita', { commandId }));

    const healed = stats(4320, 5000, 4320, 4320);
    expect(body).toMatchObject({
      serverNow: NOW,
      carogotchi: { stats: healed, wellbeing: 'well', asleep: true, version: 2 },
      interactions: {
        help: { used: 0, max: 3, kinds: { feed: 'asleep', clean: 'asleep', cheer: 'asleep' } },
        gift: { used: 1, max: 1 },
      },
      applied: true,
    });
    expect(body.transitions).toStrictEqual([
      { type: 'carogotchi.recovered', occurredAt: NOW, by: 'gift' },
    ]);
    const { after, rest } = await added(before, commandId, body);
    expect(after).toEqual({
      ...rest,
      carogotchis: [{ ...pet, ...healed, wellbeing: 'well', sick_help_count: 0, version: 2 }],
      stacks: [stack(kid.id, 'tirita', 0, 2)],
      usage: [{ member_id: kid.id, usage_type: 'gift', clan_day: clanDay(NOW), count: 1 }],
    });
    const people = {
      actor_member_id: kid.id,
      actor_family_id: familyA.id,
      carogotchi_id: pet.id,
      owner_member_id: other.id,
      owner_family_id: familyB.id,
      occurred_at: NOW,
      recorded_at: NOW,
    };
    expect(after.activity).toHaveLength(2);
    expect(after.activity).toMatchObject([
      { ...people, type: 'interaction.gift', payload: { itemId: 'tirita', applied: true } },
      { ...people, type: 'carogotchi.recovered', id: `carogotchi.recovered:${pet.id}:${NOW}` },
    ]);
    // Whole: `toMatchObject` would hide a key too many.
    expect(after.activity.map(({ payload }) => payload)).toStrictEqual([
      { itemId: 'tirita', applied: true },
      { by: 'gift' },
    ]);
  });

  it('E06-REQ-65, E06-REQ-69, E06-REQ-71, E06-REQ-72 (R70, R85, R88, R89): a toy, that its owner did not have', async () => {
    const context = await neighbours({ pelota: 3 }, { version: 4 });
    const { world, pet, phone } = context;
    const { kid, other, familyA, familyB } = world;
    await forgetPrizes(context);
    const before = await kept();
    const commandId = newCommandId();

    const { body } = await success(await sendGift(phone, pet.id, 'pelota', { commandId }));

    expect(body).toStrictEqual({
      serverNow: NOW,
      carogotchi: (await pageOf(phone, pet.id)).carogotchi,
      transitions: [],
      interactions: {
        help: { used: 0, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 1, max: 1 },
        emote: { used: 0, max: 5 },
        date: { used: 0, max: 1 },
      },
      applied: false,
    });
    expect(body.carogotchi).toMatchObject({ version: 4, stats: stats(0, 0, 0, 0) });
    const { after, rest } = await added(before, commandId, body);
    expect(after).toEqual({
      ...rest,
      carogotchis: [pet],
      stacks: expect.arrayContaining([
        stack(kid.id, 'pelota', 2, 2),
        stack(other.id, 'pelota', 1, 1),
      ]),
      usage: [{ member_id: kid.id, usage_type: 'gift', clan_day: clanDay(NOW), count: 1 }],
    });
    expect(after.stacks).toHaveLength(2);
    expect(after.activity).toHaveLength(1);
    expect(after.activity[0]).toMatchObject({
      type: 'interaction.gift',
      actor_member_id: kid.id,
      actor_family_id: familyA.id,
      carogotchi_id: pet.id,
      owner_member_id: other.id,
      owner_family_id: familyB.id,
      occurred_at: NOW,
      recorded_at: NOW,
      clan_day: clanDay(NOW),
    });
    expect(after.activity[0]?.payload).toStrictEqual({ itemId: 'pelota', applied: false });
  });

  it.each([0, 5])(
    'E06-REQ-65, E06-REQ-69 (R85, R86): a toy, to an owner with %i of it',
    async (quantity) => {
      const { world, pet, phone } = await neighbours({ peonza: 1 });
      await seedStack(world.other.id, 'peonza', quantity);
      await seedStack(world.other.id, 'cometa', 1);
      await seedStack(world.tutor.id, 'peonza', 7);

      await gifted(await sendGift(phone, pet.id, 'peonza'));

      // No row is taken away: a stack that runs out stays with 0.
      expect(await held(world.kid.id)).toEqual({ peonza: 0 });
      expect(await held(world.other.id)).toEqual({ peonza: quantity + 1, cometa: 1 });
      expect(await held(world.tutor.id), 'of nobody else').toEqual({ peonza: 7 });
    },
  );

  it.each([...FOODS, ...MEDICINES])(
    'E06-REQ-69 (R70): `%s` never reaches the backpack of its owner',
    async (itemId) => {
      const { world, pet, phone } = await neighbours({ [itemId]: 2 });
      await seedStack(world.other.id, itemId, 4);

      await gifted(await sendGift(phone, pet.id, itemId));

      expect(await held(world.kid.id)).toEqual({ [itemId]: 1 });
      expect(await held(world.other.id)).toEqual({ [itemId]: 4 });
    },
  );
});

describe('each of the nine', () => {
  const AS_LEFT = {
    baya: [stats(4320, 0, 0, 0), 'sick'],
    galleta: [stats(2880, 0, 1440, 0), 'sick'],
    sopa: [stats(5760, 0, 0, 0), 'sick'],
    pelota: [stats(0, 0, 0, 0), 'sick'],
    peonza: [stats(0, 0, 0, 0), 'sick'],
    cometa: [stats(0, 0, 0, 0), 'sick'],
    tirita: [stats(4320, 4320, 4320, 4320), 'well'],
    jarabe: [stats(5760, 5760, 5760, 5760), 'well'],
    infusion: [stats(7200, 7200, 7200, 7200), 'well'],
  } as const;

  it('are those of the content', () => {
    expect(NINE).toEqual(Object.keys(AS_LEFT));
  });

  it.each(Object.entries(AS_LEFT))(
    'E06-REQ-63 to E06-REQ-65 (R70): `%s` to one that is sick with nothing',
    async (itemId, [left, wellbeing]) => {
      const { pet, phone } = await neighbours({ [itemId]: 1 }, { sick_help_count: 1 });
      const applied = !TOYS.includes(itemId);

      const answer = await gifted(await sendGift(phone, pet.id, itemId));

      expect(answer).toMatchObject({
        applied,
        carogotchi: { stats: left, wellbeing, version: applied ? 2 : 1 },
      });
      expect(answer.transitions.map((one) => one.type)).toEqual(
        wellbeing === 'well' ? ['carogotchi.recovered'] : [],
      );
      expect(await petRow(pet.id)).toEqual({
        ...pet,
        ...left,
        wellbeing,
        sick_help_count: wellbeing === 'well' ? 0 : 1,
        version: applied ? 2 : 1,
      });
      expect((await giftFacts()).map(({ payload }) => payload)).toEqual([{ itemId, applied }]);
    },
  );
});

/** The table of R75, cell by cell: what each kind of item gets of each Carogotchi of another. */
const AT = (food: number, seed: CarogotchiSeed = {}): CarogotchiSeed => ({
  ...FIVE_THOUSAND,
  food,
  ...seed,
});
const SAD = { wellbeing: 'sad', sad_since: NOW } as const;
const SICK = { wellbeing: 'sick' } as const;
const ASLEEP = { asleep: 1, energy: 100 } as const;
const CELLS: readonly [string, CarogotchiSeed, food: string, medicine: string, toy: string][] = [
  ['an egg', { stage: 'egg' }, 'egg', 'egg', 'egg'],
  ['awake and well, Comida just below the cap (R127)', AT(5759), 'ok', 'not_sick', 'ok'],
  ['awake and sad, Comida at 0', AT(0, SAD), 'ok', 'not_sick', 'ok'],
  [
    'awake and sad, Comida just below the cap',
    AT(5759, { hygiene: 0, ...SAD }),
    'ok',
    'not_sick',
    'ok',
  ],
  ['awake and well, Comida at the cap', AT(5760), 'not_needed', 'not_sick', 'ok'],
  ['awake and well, Comida at 5', AT(5761), 'not_needed', 'not_sick', 'ok'],
  ['awake and sad, Comida at 5', AT(7000, { hygiene: 0, ...SAD }), 'not_needed', 'not_sick', 'ok'],
  ['sick, Comida at 0', AT(0, SICK), 'ok', 'ok', 'ok'],
  ['sick, Comida just below the cap', AT(5759, SICK), 'ok', 'ok', 'ok'],
  ['sick, Comida at the cap', AT(5760, SICK), 'not_needed', 'ok', 'ok'],
  ['sick, Comida at 5', AT(5761, SICK), 'not_needed', 'ok', 'ok'],
  ['asleep and well', AT(3000, ASLEEP), 'asleep', 'not_sick', 'ok'],
  ['asleep and full', { ...FULL, ...ASLEEP }, 'asleep', 'not_sick', 'ok'],
  ['asleep and sad', AT(0, { ...SAD, ...ASLEEP }), 'asleep', 'not_sick', 'ok'],
  ['asleep and sick', AT(0, { ...SICK, ...ASLEEP }), 'asleep', 'ok', 'ok'],
  ['asleep, sick and full', { ...FULL, ...SICK, ...ASLEEP }, 'asleep', 'ok', 'ok'],
];

describe('which item fits (R75)', () => {
  it.each(CELLS)('E06-REQ-63 to E06-REQ-66: %s', async (_, seed, food, medicine, toy) => {
    const { world, phoneOf } = await setUp();
    await seedAllItems(world.kid.id);
    const phone = await phoneOf('kid');
    const expected = [
      ...FOODS.map((itemId) => [itemId, food] as const),
      ...MEDICINES.map((itemId) => [itemId, medicine] as const),
      ...TOYS.map((itemId) => [itemId, toy] as const),
    ];
    const make = seed.stage === 'egg' ? seedReadyEgg : seedBaby;
    const pet = await make(world.other.id, seed);

    for (const [itemId, reason] of expected.filter(([, one]) => one !== 'ok')) {
      await expectRefusal(() => sendGift(phone, pet.id, itemId), reason);
    }
    // One gift a day: each of those that fit comes from somebody who has not given any.
    for (const [at, [itemId]] of expected.filter(([, one]) => one === 'ok').entries()) {
      await resetDatabase();
      const again = await setUp();
      await seedAllItems(again.world.kid.id);
      const fresh = await (at % 2 ? seedAdult : make)(again.world.other.id, seed);
      const answer = await gifted(await sendGift(await again.phoneOf('kid'), fresh.id, itemId));
      expect(answer.applied, itemId).toBe(!TOYS.includes(itemId));
    }
  });

  it('E06-REQ-66: a cold egg too, and with the uses of the day spent', async () => {
    const { world, phoneOf } = await setUp();
    await seedAllItems(world.kid.id);
    await seedUsage(world.kid.id, LIMITS.gift, NOW, 'gift');
    const pet = await seedCarogotchi(world.other.id);
    const phone = await phoneOf('kid');

    for (const itemId of NINE) await expectRefusal(() => sendGift(phone, pet.id, itemId), 'egg');
  });
});

describe('the batch (R88)', () => {
  const APPLIED = ['item_stacks', 'carogotchis', 'daily_usage', 'command_receipts'];
  it.each([
    ['baya', APPLIED, ['interaction.gift']],
    ['tirita', APPLIED, ['interaction.gift', 'carogotchi.recovered']],
    [
      'pelota',
      ['item_stacks', 'item_stacks', 'daily_usage', 'command_receipts'],
      ['interaction.gift'],
    ],
  ])(
    'E06-REQ-69, E06-REQ-70, E06-REQ-71: `%s`: only one, with its guards, statements and facts in order',
    async (itemId, tables, types) => {
      const { world, pet, phone } = await neighbours({ [itemId]: 1 }, { version: 4 });
      const { kid, other } = world;
      const sent = recorded(phone);

      await gifted(await sendGift(sent.phone, pet.id, itemId));

      expect(sent.batches).toHaveLength(1);
      const [batch] = sent.batches;
      const isToy = itemId === 'pelota';
      expect(batch?.guards).toEqual([
        guards.memberActive(kid.id),
        guards.memberActive(other.id),
        ...(isToy ? [] : [guards.versionIs('carogotchis', pet.id, 4)]),
        { name: 'itemQuantityAtLeast', memberId: kid.id, itemId, min: 1 },
        guards.usageBelow(kid.id, clanDay(NOW), LIMITS.gift, 'gift'),
      ]);
      expect(batch?.statements.map(tableOf)).toEqual(tables);
      // The spend first, and then the one more of the owner.
      expect(batch?.statements[0]?.params).toContain(kid.id);
      if (isToy) expect(batch?.statements[1]?.params).toContain(other.id);
      expect(batch?.facts?.map(({ type }) => type)).toEqual(types);
    },
  );

  it.each(['baya', 'tirita', 'pelota'])(
    'E06-REQ-71: `%s`: if any part of it cannot be saved, nothing is',
    async (itemId) => {
      const { pet, phone } = await neighbours({ [itemId]: 1 });
      const before = await kept();
      captureConsole();

      for (const table of ['activity', 'command_receipts', 'daily_usage']) {
        await refusing(table, async () => {
          expect((await sendGift(phone, pet.id, itemId)).status).toBeGreaterThanOrEqual(400);
        });
        expect(await kept(), table).toEqual(before);
      }
    },
  );
});

describe('the answer (R71)', () => {
  it('E06-REQ-62: is what a visit reads next', async () => {
    const seeds: [string, (memberId: string) => ReturnType<typeof seedSick>][] = [
      ['baya', (id) => seedSick(id)],
      ['jarabe', (id) => seedSick(id, { asleep: 1 })],
      ['cometa', (id) => seedNeedy(id)],
      // It leaves its meter full: the help is not needed any more (R11).
      ['sopa', (id) => seedNeedy(id, stats(4000, 1000, 5000, 5000))],
    ];
    const kinds = [];
    for (const [itemId, seed] of seeds) {
      await resetDatabase();
      const { world, phoneOf } = await setUp();
      await seedStack(world.kid.id, itemId, 1);
      const pet = await seed(world.other.id);
      const phone = await phoneOf('kid');

      const answer = await gifted(await sendGift(phone, pet.id, itemId));

      const { carogotchi, interactions } = await pageOf(phone, pet.id);
      expect(answer.carogotchi).toEqual(carogotchi);
      expect(answer.interactions).toEqual(interactions);
      kinds.push(answer.interactions.help.kinds.feed);
    }
    expect(kinds).toEqual(['ok', 'asleep', 'ok', 'not_needed']);
  });

  it.each(['baya', 'pelota'])(
    'E06-REQ-62: `%s`: one that could grow says so, and not what its owner can do',
    async (itemId) => {
      const { pet, phone } = await neighbours({ [itemId]: 5 }, { growth_minutes: MINUTES_TO_GROW });

      const { body } = await success(await sendGift(phone, pet.id, itemId));

      expect(body.carogotchi).toMatchObject({ evolveReady: true });
      expect(body.carogotchi).not.toHaveProperty('actions');
      // Nor how many are left.
      expect(Object.keys(body).sort()).toEqual(
        ['serverNow', 'carogotchi', 'transitions', 'interactions', 'applied'].sort(),
      );
    },
  );

  it.each(['baya', 'tirita', 'pelota'])(
    'E06-REQ-72 (R89): `%s` never happens before what was last saved of it',
    async (itemId) => {
      const ahead = NOW + 5 * MINUTE;
      const { pet, phone } = await neighbours({ [itemId]: 1 }, { last_updated_at: ahead });

      const answer = await gifted(await sendGift(phone, pet.id, itemId));

      expect(answer.serverNow).toBe(NOW);
      for (const { occurredAt } of answer.transitions) expect(occurredAt).toBe(ahead);
      expect(answer.transitions).toHaveLength(itemId === 'tirita' ? 1 : 0);
      const found = await facts();
      expect(found).toHaveLength(itemId === 'tirita' ? 2 : 1);
      for (const fact of found)
        expect(fact).toMatchObject({ occurred_at: ahead, recorded_at: NOW });
    },
  );
});

describe('what time had left to save', () => {
  const FROM = NOW - 3400 * MINUTE;
  const PENDING = [NEGLECT.sad(FROM), NEGLECT.sick(FROM)];

  it.each([
    ['baya', []],
    ['tirita', [{ type: 'carogotchi.recovered', occurredAt: NOW, by: 'gift' }]],
  ] as const)('E06-REQ-71 (R70, R88): `%s`: goes first and is of nobody', async (itemId, own) => {
    const { world, phoneOf } = await setUp();
    await seedStack(world.kid.id, itemId, 1);
    const pet = await seedBaby(world.other.id, { last_updated_at: FROM });

    const answer = await gifted(await sendGift(await phoneOf('kid'), pet.id, itemId));

    expect(answer.transitions).toStrictEqual([...PENDING, ...own]);
    const by = { actor: world.kid.id, at: NOW, recorded: NOW };
    expect(await factLines()).toEqual([
      ...PENDING.map(({ type, occurredAt }) => ({
        type,
        actor: null,
        at: occurredAt,
        recorded: NOW,
        payload: type === 'carogotchi.became_sad' ? { stats: ['food', 'happiness'] } : {},
      })),
      { type: 'interaction.gift', ...by, payload: { itemId, applied: true } },
      ...own.map(({ type }) => ({ type, ...by, payload: { by: 'gift' } })),
    ]);
    const saved = (await facts()) as { id?: unknown; actor_family_id?: unknown }[];
    expect(saved.slice(0, 2).map(({ id }) => id)).toEqual(idsOf(pet.id, PENDING));
    expect(saved.slice(0, 2).map((fact) => fact.actor_family_id)).toEqual([null, null]);
    expect(await petRow(pet.id)).toMatchObject({
      wellbeing: itemId === 'tirita' ? 'well' : 'sick',
      sick_help_count: 0,
      version: 2,
    });
  });

  it('E06-REQ-65 (D-E06-71): a toy does not save it, though its answer shows how it is', async () => {
    const { world, phoneOf } = await setUp();
    await seedStack(world.kid.id, 'cometa', 1);
    const pet = await seedBaby(world.other.id, { last_updated_at: FROM });
    const phone = await phoneOf('kid');

    const answer = await gifted(await sendGift(phone, pet.id, 'cometa'));

    expect(answer).toMatchObject({
      applied: false,
      transitions: [],
      carogotchi: { wellbeing: 'sick', stats: { food: 0, happiness: 0 }, version: 1 },
    });
    const { carogotchi, interactions } = await pageOf(phone, pet.id);
    expect(answer.carogotchi).toEqual(carogotchi);
    expect(answer.interactions).toEqual(interactions);
    expect(await petRow(pet.id)).toEqual(pet);
    expect((await factLines()).map(({ type, at }) => [type, at])).toEqual([
      ['interaction.gift', NOW],
    ]);
  });

  it.each([
    ['baya', { asleep: 1, ...stats(1500, 7200, 7200, 100) }, 'asleep'],
    ['tirita', stats(2000, 7200, 7200, 7200), 'not_sick'],
  ] as const)(
    'E06-REQ-66 (R80): `%s`: a refusal does not save it',
    async (itemId, seed, reason) => {
      const { world, phoneOf } = await setUp();
      await seedStack(world.kid.id, itemId, 1);
      const pet = await seedAdult(world.other.id, { ...seed, last_updated_at: NOW - 400 * MINUTE });
      const phone = await phoneOf('kid');

      await expectRefusal(() => sendGift(phone, pet.id, itemId), reason);

      // It was indeed sad by now.
      expect((await pageOf(phone, pet.id)).carogotchi.wellbeing).toBe('sad');
    },
  );

  it('E06-REQ-63 (R65): what counts is how it is now: it has woken up, and is hungry', async () => {
    const { world, phoneOf } = await setUp();
    await seedStack(world.kid.id, 'baya', 1);
    const pet = await seedAdult(world.other.id, {
      asleep: 1,
      ...stats(5900, 5000, 5000, 7000),
      last_updated_at: NOW - 200 * MINUTE,
    });

    const answer = await gifted(await sendGift(await phoneOf('kid'), pet.id, 'baya'));

    expect(answer.carogotchi).toMatchObject({ asleep: false, stats: { food: 5760 } });
    expect(await petRow(pet.id)).toMatchObject({ asleep: 0, food: 5760 });
  });
});

describe('it changes hands, and is not won (R84, R87)', () => {
  it.each(['baya', 'tirita', 'pelota'])(
    'E06-REQ-72: `%s`: neither grant, `item.used`, `item.granted`, streak nor egg, of either of the two',
    async (itemId) => {
      const context = await neighbours({ [itemId]: 1 }, { stage: 'adult', evolved_at: NOW });
      const { pet, phone } = context;
      await forgetPrizes(context);
      const grants = await rows('grants');

      await gifted(await sendGift(phone, pet.id, itemId));

      expect(await rows('grants')).toEqual(grants);
      expect(await rows('streaks')).toEqual([]);
      const types = (await facts()).map((fact) => (fact as { type?: string }).type);
      expect(types).toEqual(
        itemId === 'tirita' ? ['interaction.gift', 'carogotchi.recovered'] : ['interaction.gift'],
      );
    },
  );

  it('E06-REQ-65: its owner plays with the toy that they were given, as with any', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, stats(3000, 3000, 1500, 7000));
    await seedStack(world.kid.id, 'peonza', 1);
    await gifted(await sendGift(await phoneOf('kid'), pet.id, 'peonza'));

    const own = await phoneOf('other');
    const items = await success(await own.get('/api/items'));
    expect(items.body.items).toEqual([{ itemId: 'peonza', quantity: 1 }]);
    const played = await cared(await takeCareWith(own, pet.id, 'play', 'peonza'));

    expect(played.carogotchi.stats.happiness).toBe(4380);
    expect(await held(world.other.id)).toEqual({ peonza: 0 });
  });
});

describe('what is told of it (R91, R92)', () => {
  it.each(['baya', 'tirita', 'pelota'])(
    'D-E06-37: `%s`: its owner sees what it left, and not who nor that it was a gift',
    async (itemId) => {
      const { world, pet, phone, phoneOf } = await neighbours({ [itemId]: 1 });
      const own = await phoneOf('other');
      const third = await phoneOf('otherTutor');
      await gifted(await sendGift(phone, pet.id, itemId));

      for (const one of [own, third]) {
        for (const path of [
          '/api/carogotchis',
          '/api/items',
          '/api/carodex',
          '/api/me',
          pagePath(pet.id),
          `/api/members/${world.other.id}/carogotchis`,
        ]) {
          const text = JSON.stringify((await success(await one.get(path))).body);
          expect(text, path).not.toContain(world.kid.id);
          expect(text, path).not.toContain(world.kid.display_name);
        }
      }
      const mine = await success(await own.get('/api/carogotchis'));
      expect(JSON.stringify(mine.body)).not.toMatch(/gift/i);
      const backpack = await success(await own.get('/api/items'));
      expect(backpack.body).toStrictEqual({
        serverNow: NOW,
        memberId: world.other.id,
        items: itemId === 'pelota' ? [{ itemId, quantity: 1 }] : [],
      });
    },
  );

  it('AD-16 (R92): no name is stored with it, but that of the Carogotchi in the receipt', async () => {
    const { world, pet, phone } = await neighbours({ baya: 1 });
    await gifted(await sendGift(phone, pet.id, 'baya'));

    const { kid, other, familyA, familyB } = world;
    const people = [kid.display_name, other.display_name, familyA.name, familyB.name];
    const receipts = JSON.stringify(await rows('command_receipts'));
    for (const name of people) expect(receipts, name).not.toContain(name);
    const text = JSON.stringify([await facts(), await rows('daily_usage')]);
    for (const name of [...people, String(pet.name)]) expect(text, name).not.toContain(name);
  });

  it('AD-16 (R92): the log has the route and nothing else, whatever it answers', async () => {
    const { world, pet, phone } = await neighbours({ sopa: 1 });
    const own = await seedBaby(world.kid.id);
    const commandId = newCommandId();
    const logs = captureConsole();

    await gifted(await sendGift(phone, pet.id, 'sopa', { commandId }));
    await sendGift(phone, pet.id, 'sopa', { commandId });
    await sendGift(phone, pet.id, 'sopa');
    await sendGift(phone, own.id, 'sopa', { commandId });
    await sendGift(phone, 'nope', 'sopa', { commandId });
    await sendGift(phone, pet.id, 'sopa', { commandId, memberId: world.tutor.id });
    await sendGift(phone, pet.id, 'no-such-item');
    await sendGift(phone, pet.id, 'Una sopa');

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records).toHaveLength(8);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
      expect(String(record[LOG_KEYS.route])).toMatch(/^(POST )?\/api\/carogotchis\/:id\/gift$/);
    }
    const text = logs.text();
    for (const secret of [
      pet.id,
      own.id,
      commandId,
      'sopa',
      'no-such-item',
      'itemId',
      String(pet.name),
      ...[world.kid, world.other, world.tutor].flatMap((one) => [one.id, one.display_name]),
      ...[world.familyA, world.familyB].flatMap((one) => [one.id, one.name]),
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });
});

it('E06-REQ-64, E06-REQ-70: «Verify» of the story: healed with one item less, and no second gift that day', async () => {
  const { world, pet, phone } = await neighbours({ tirita: 2, baya: 1 });

  await gifted(await sendGift(phone, pet.id, 'tirita'));

  expect(await petRow(pet.id)).toMatchObject({ wellbeing: 'well' });
  expect(await held(world.kid.id)).toEqual({ tirita: 1, baya: 1 });
  // A `baya` that fits: Comida is at 3.
  expect(await answerOf(await sendGift(phone, pet.id, 'baya'))).toBe('409 daily_limit_reached');
  expect(await factsOfType('carogotchi.recovered')).toHaveLength(1);
});
