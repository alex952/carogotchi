import { env } from 'cloudflare:workers';
import { items, limits } from '@caromagotchi/content/data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { overtaken, setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { type Browser, newBrowser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  EMPTY,
  FULL,
  facts,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { rowById, rows, snapshotExceptRenewal, update } from '../../../test/support/inspect';
import { seedStack, stacksOf, takeCareWith } from '../../../test/support/items';
import { retiredByAdmin } from '../../../test/support/retirement';
import { gifted, seedSick, sendGift, sendHelp, told } from '../../../test/support/social';
import { AN_UNKNOWN_ID } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What a gift saves, what it refuses and its races. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const MINUTE = 60_000;
const TODAY = '2026-01-15';
/** Awake, and any food fits. */
const hungry = { food: 3000, hygiene: 5000, happiness: 5000, energy: 5000 } as const;

const FOOD = 'baya';
const TOY = 'pelota';
const MEDICINE = 'tirita';

/** `ok`, or the code of the refusal with its reason or fields. */
async function outcome(response: Response): Promise<string> {
  if (response.status === 200) return 'ok';
  const { code, details } = (await told(response.clone())) as {
    code?: string;
    details?: { reason?: string; fields?: string[] };
  };
  return [code, details?.reason ?? details?.fields?.join()].filter(Boolean).join(' ');
}

const usesOf = async (memberId: string, type = 'gift') =>
  (await rows('daily_usage')).find((row) => row.member_id === memberId && row.usage_type === type)
    ?.count ?? 0;
const left = async (memberId: string, itemId: string) =>
  (await stacksOf(memberId)).find((row) => row.item_id === itemId)?.quantity;
const typesOf = async () => (await rows('activity')).map(({ type }) => type);

/** The kid, with two units of each item, their phone and somebody else of another Family. */
async function giver(quantity = 2) {
  const setup = await setUp();
  const { kid, other, tutor } = setup.world;
  for (const { id } of items) await seedStack(kid.id, id, quantity);
  const phone = await setup.phoneOf('kid');
  return { ...setup, kid, other, tutor, phone };
}

/** The same phone, and the batches of its commands. */
function watched(phone: Browser) {
  const batches: Batch[] = [];
  const real = createD1Store(env.DB);
  const store: Store = {
    ...real,
    commitBatch: (batch) => {
      if (batch.guards.length > 0) batches.push(batch);
      return real.commitBatch(batch);
    },
  };
  return { batches, phone: sameBrowser(phone, { store }) };
}

/** What a statement writes: its verb and its table. */
const targetsOf = ({ statements }: Batch) =>
  statements.map(({ sql }) => sql.match(/(?:INSERT INTO|UPDATE) \w+/)?.[0]);

const usageBelow = (memberId: string) => ({
  name: 'usageBelow',
  memberId,
  usageType: 'gift',
  clanDay: TODAY,
  max: limits.gift,
});

describe('a gift', () => {
  it('R70, R71, R88 to R90: medicine heals at once, in one batch and with its facts in order', async () => {
    const { kid, other, phone, world } = await giver();
    // It fell sick with nobody looking.
    const lastSaved = TEST_NOW - 3360 * MINUTE;
    const pet = await seedBaby(other.id, { last_updated_at: lastSaved, version: 4 });
    await seedUsage(kid.id, 2, TEST_NOW, 'emote');
    await seedUsage(kid.id, 1, TEST_NOW, 'help');
    const before = await snapshotExceptRenewal();
    const seen = watched(phone);

    const body = await gifted(await sendGift(seen.phone, pet.id, MEDICINE));

    const stats = { food: 4320, hygiene: 4320, happiness: 4320, energy: 4320 };
    expect(body).toMatchObject({
      serverNow: TEST_NOW,
      applied: true,
      carogotchi: { id: pet.id, wellbeing: 'well', stats, version: 5 },
      interactions: {
        help: { used: 1, max: limits.help, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 1, max: limits.gift },
        emote: { used: 2, max: limits.emote },
      },
    });
    expect(body.transitions).toStrictEqual([
      {
        type: 'carogotchi.became_sad',
        occurredAt: lastSaved + 1920 * MINUTE,
        stats: ['food', 'happiness'],
      },
      { type: 'carogotchi.became_sick', occurredAt: TEST_NOW },
      { type: 'carogotchi.recovered', occurredAt: TEST_NOW, by: 'gift' },
    ]);
    expect(seen.batches.map(({ guards }) => guards)).toEqual([
      [
        { name: 'memberActive', memberId: kid.id },
        { name: 'memberActive', memberId: other.id },
        { name: 'versionIs', table: 'carogotchis', id: pet.id, version: 4 },
        { name: 'itemQuantityAtLeast', memberId: kid.id, itemId: MEDICINE, min: 1 },
        usageBelow(kid.id),
      ],
    ]);
    expect(seen.batches.map(targetsOf)).toEqual([
      [
        'UPDATE item_stacks',
        'UPDATE carogotchis',
        'INSERT INTO daily_usage',
        'INSERT INTO command_receipts',
      ],
    ]);
    expect(await rowById('carogotchis', pet.id)).toEqual({
      ...pet,
      ...stats,
      wellbeing: 'well',
      sad_since: null,
      growth_minutes: 1919,
      last_updated_at: TEST_NOW,
      sick_help_count: 0,
      version: 5,
    });
    const byKid = { actor_member_id: kid.id, actor_family_id: world.familyA.id };
    const nobody = { actor_member_id: null, actor_family_id: null };
    const common = {
      carogotchi_id: pet.id,
      owner_member_id: other.id,
      owner_family_id: world.familyB.id,
      recorded_at: TEST_NOW,
    };
    expect(await facts()).toMatchObject([
      { ...common, ...nobody, type: 'carogotchi.became_sad' },
      { ...common, ...nobody, type: 'carogotchi.became_sick' },
      {
        ...common,
        ...byKid,
        type: 'interaction.gift',
        occurred_at: TEST_NOW,
        payload: { itemId: MEDICINE, applied: true },
      },
      {
        ...common,
        ...byKid,
        id: `carogotchi.recovered:${pet.id}:${TEST_NOW}`,
        type: 'carogotchi.recovered',
        payload: { by: 'gift' },
      },
    ]);
    const after = await snapshotExceptRenewal();
    // R87: it is not won, and the owner gets no item.
    expect(after.grants).toEqual(before.grants);
    expect(await stacksOf(other.id)).toEqual([]);
    expect(await left(kid.id, MEDICINE)).toBe(1);
    expect(await usesOf(kid.id)).toBe(1);
    expect(JSON.parse(String(after.command_receipts?.[0]?.response))).toEqual(body);
  });

  it('R67: food neither heals nor counts, and `kinds` are those of the one that is left', async () => {
    const { kid, other, phone } = await giver();
    const { id } = await seedSick(other.id, { sick_help_count: 2, last_updated_at: TEST_NOW + 5 });

    const body = await gifted(await sendGift(phone, id, 'sopa'));

    expect(body).toMatchObject({
      applied: true,
      transitions: [],
      carogotchi: { wellbeing: 'sick', stats: { food: 5760, hygiene: 0 }, version: 2 },
    });
    expect(await rowById('carogotchis', id)).toMatchObject({ food: 5760, sick_help_count: 2 });
    // Never dated before what it has already lived.
    expect(await facts()).toMatchObject([
      { type: 'interaction.gift', occurred_at: TEST_NOW + 5, recorded_at: TEST_NOW },
    ]);
    expect(await left(kid.id, 'sopa')).toBe(1);

    const well = await seedBaby(other.id, hungry);
    await env.DB.prepare('DELETE FROM daily_usage').run();
    const { interactions } = await gifted(await sendGift(phone, well.id, FOOD));
    expect(interactions.help.kinds).toEqual({ feed: 'not_needed', clean: 'ok', cheer: 'ok' });
  });

  it('R70, R88, D-E06-71: a toy goes to its owner and saves nothing of the Carogotchi', async () => {
    const { kid, other, phone } = await giver();
    const pet = await seedBaby(other.id, { last_updated_at: TEST_NOW - 3360 * MINUTE });
    const seen = watched(phone);

    const body = await gifted(await sendGift(seen.phone, pet.id, TOY));

    expect(body).toMatchObject({
      applied: false,
      transitions: [],
      // As it is now, although nobody has saved it.
      carogotchi: { wellbeing: 'sick', stats: { food: 0, hygiene: 480 }, version: pet.version },
      interactions: { gift: { used: 1 }, help: { kinds: { feed: 'ok' } } },
    });
    expect(await rowById('carogotchis', pet.id)).toEqual(pet);
    expect(seen.batches.map(({ guards }) => guards)).toEqual([
      [
        { name: 'memberActive', memberId: kid.id },
        { name: 'memberActive', memberId: other.id },
        { name: 'itemQuantityAtLeast', memberId: kid.id, itemId: TOY, min: 1 },
        usageBelow(kid.id),
      ],
    ]);
    expect(seen.batches.map(targetsOf)).toEqual([
      [
        'UPDATE item_stacks',
        'INSERT INTO item_stacks',
        'INSERT INTO daily_usage',
        'INSERT INTO command_receipts',
      ],
    ]);
    // R85: a stack of the owner that did not exist.
    expect(await stacksOf(other.id)).toMatchObject([{ item_id: TOY, quantity: 1, version: 1 }]);
    expect(await left(kid.id, TOY)).toBe(1);
    expect(await facts()).toMatchObject([
      {
        type: 'interaction.gift',
        actor_member_id: kid.id,
        owner_member_id: other.id,
        carogotchi_id: pet.id,
        occurred_at: TEST_NOW,
        payload: { itemId: TOY, applied: false },
      },
    ]);
  });

  it('R70, R89: a toy adds to what the owner has, and is dated after what it has lived', async () => {
    const { other, phone } = await giver();
    await seedStack(other.id, TOY, 3);
    const { id } = await seedAdult(other.id, { asleep: 1, last_updated_at: TEST_NOW + 5 });

    await gifted(await sendGift(phone, id, TOY));

    expect(await left(other.id, TOY)).toBe(4);
    expect(await facts()).toMatchObject([{ occurred_at: TEST_NOW + 5 }]);
  });

  it('R92: the log has neither who, nor whose, nor what was sent', async () => {
    const { kid, other, phone } = await giver();
    const { id } = await seedBaby(other.id, { ...hungry, name: 'Secreto' });
    const commandId = newCommandId();
    const { text } = captureConsole();

    await gifted(await sendGift(phone, id, FOOD, { commandId }));

    expect(text()).toContain('/api/carogotchis/:id/gift');
    for (const secret of [id, 'Secreto', commandId, kid.id, other.id, other.display_name, FOOD]) {
      expect(text()).not.toContain(secret);
    }
  });
});

describe('what is refused', () => {
  it('R75: which item fits, whichever it is of its kind', async () => {
    const { kid, other, phone } = await giver(9);
    // Both sides of the cap (R127).
    const four = { ...hungry, food: 5759 };
    const five = { ...hungry, food: 5760 };
    const ill = { wellbeing: 'sick' } as const;
    const table = [
      [() => seedCarogotchi(other.id), 'egg', 'egg', 'egg'],
      [() => seedBaby(other.id, four), 'ok', 'not_sick', 'ok'],
      [() => seedBaby(other.id, five), 'not_needed', 'not_sick', 'ok'],
      [() => seedAdult(other.id, { ...four, ...ill }), 'ok', 'ok', 'ok'],
      [() => seedAdult(other.id, { ...five, ...ill }), 'not_needed', 'ok', 'ok'],
      [() => seedBaby(other.id, { ...four, asleep: 1 }), 'asleep', 'not_sick', 'ok'],
      [() => seedBaby(other.id, { ...four, ...ill, asleep: 1 }), 'asleep', 'ok', 'ok'],
    ] as const;
    for (const [seed, food, medicine, toy] of table) {
      const expected = { food, medicine, toy };
      for (const { id: itemId, kind } of items) {
        await env.DB.prepare('DELETE FROM daily_usage').run();
        const pet = await seed();
        const before = await snapshotExceptRenewal();

        const said = await outcome(await sendGift(phone, pet.id, itemId));

        expect(said.replace('state_changed ', ''), `${itemId} ${food}`).toBe(expected[kind]);
        if (said !== 'ok') expect(await snapshotExceptRenewal()).toEqual(before);
      }
    }
    expect(await usesOf(kid.id)).toBe(1);
  });

  it('R77, R79, R80: each reason goes before those after it, and none saves anything', async () => {
    const { kid, other, tutor, phone } = await giver();
    await env.DB.prepare('UPDATE item_stacks SET quantity = 0 WHERE item_id IN (?, ?)')
      .bind('galleta', 'peonza')
      .run();
    await seedUsage(kid.id, limits.gift, TEST_NOW, 'gift');
    const egg = await seedCarogotchi(other.id);
    // It has something pending, and it would accept everything.
    const ill = await seedBaby(other.id, { last_updated_at: TEST_NOW - 4000 * MINUTE });
    const before = await snapshotExceptRenewal();
    const giving = async (id: string, itemId: unknown, memberId?: string) =>
      outcome(await sendGift(phone, id, itemId, { memberId }));

    expect(await outcome(await sendGift(newBrowser(), egg.id, 'NO', { memberId: kid.id }))).toBe(
      'validation_failed itemId',
    );
    for (const memberId of [other.id, tutor.id]) {
      expect(await giving(egg.id, 'nada', memberId)).toBe('forbidden');
    }
    expect(await giving(egg.id, 'nada')).toBe('validation_failed itemId');
    expect(await giving(egg.id, 'galleta')).toBe('state_changed no_item');
    expect(await giving(egg.id, 'peonza')).toBe('state_changed no_item');
    for (const itemId of [FOOD, MEDICINE, TOY]) {
      expect(await giving(egg.id, itemId)).toBe('state_changed egg');
      const spent = await sendGift(phone, ill.id, itemId);
      expect((await told(spent.clone())) as object).not.toHaveProperty('details');
      expect(await outcome(spent)).toBe('daily_limit_reached');
    }

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('R67, R77: a stack that never existed is none left', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedBaby(world.other.id, hungry);
    expect(await outcome(await sendGift(await phoneOf('kid'), id, FOOD))).toBe(
      'state_changed no_item',
    );
  });

  it('R74: to any other, whatever the role, while there is such a one', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id);
    const strange = await seedBaby(world.tutor.id, { species_id: 'desconocida' });
    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      await seedStack(world[who].id, TOY, 1);
      const phone = await phoneOf(who);
      const to = async (id: string) => outcome(await sendGift(phone, id, TOY));
      expect([
        await to(gone.id),
        await to(strange.id),
        await to(AN_UNKNOWN_ID),
        await to('no-uuid'),
        await to(resting.id),
        await to(home.id),
      ]).toEqual([
        ...Array(4).fill('not_found'),
        ...(who === 'kid' ? ['forbidden', 'forbidden'] : ['not_found', 'ok']),
      ]);
    }
  });
});

describe('the limit of the day', () => {
  it('R81, R82: one of each Member, whatever it is, apart from the others', async () => {
    const { kid, other, tutor, phone, phoneOf } = await giver();
    const one = await seedBaby(other.id, hungry);
    const another = await seedBaby(tutor.id, hungry);
    const own = await seedBaby(kid.id, hungry);
    await seedUsage(kid.id, DAILY_MAX);
    await seedUsage(kid.id, limits.emote, TEST_NOW, 'emote');
    const streaks = await rows('streaks');

    await gifted(await sendGift(phone, one.id, TOY));
    expect(await outcome(await sendGift(phone, another.id, FOOD))).toBe('daily_limit_reached');
    expect(await left(kid.id, FOOD)).toBe(2);
    expect(await outcome(await sendHelp(phone, another.id))).toBe('ok');
    expect(await outcome(await takeCare(phone, own.id, 'feed'))).toBe('daily_limit_reached');
    expect([await usesOf(kid.id), await usesOf(kid.id, 'command')]).toEqual([1, DAILY_MAX]);
    // R84: neither has won anything.
    expect(await rows('streaks')).toEqual(streaks);
    expect(await typesOf()).toEqual(['interaction.gift', 'interaction.help']);

    await seedStack(tutor.id, FOOD, 1);
    expect(await outcome(await sendGift(await phoneOf('tutor'), one.id, FOOD))).toBe('ok');
  });

  it('R82: changes at midnight in Madrid', async () => {
    const { kid, other, phone } = await giver();
    const { id } = await seedSick(other.id);
    await seedUsage(kid.id, limits.gift, TEST_NOW, 'gift');
    const at = async (instant: number) => {
      const clock = new TestClock();
      clock.advance(instant - TEST_NOW);
      return outcome(await sendGift(sameBrowser(phone, { clock }), id, MEDICINE));
    };

    const midnight = Date.UTC(2026, 0, 15, 23);
    expect(await at(midnight - 1)).toBe('daily_limit_reached');
    expect(await at(midnight)).toBe('ok');
  });
});

describe('twice, and at once', () => {
  it('R93: the same command gives the same answer, and another body is refused', async () => {
    const { kid, other, tutor, phone } = await giver(1);
    const { id } = await seedBaby(other.id, hungry);
    const another = await seedBaby(other.id, hungry);
    const commandId = newCommandId();
    const first = await (await sendGift(phone, id, FOOD, { commandId })).text();
    const before = await snapshotExceptRenewal();
    const clock = new TestClock();
    clock.advance(1440 * MINUTE);

    const later = await sendGift(sameBrowser(phone, { clock }), id, FOOD, { commandId });
    expect(await later.text()).toBe(first);
    for (const sent of [
      sendGift(phone, id, TOY, { commandId }),
      sendGift(phone, another.id, FOOD, { commandId }),
      sendGift(phone, id, FOOD, { commandId, memberId: tutor.id }),
    ]) {
      expect(await outcome(await sent)).toBe('validation_failed commandId');
    }

    expect(await snapshotExceptRenewal()).toEqual(before);
    expect([await left(kid.id, FOOD), await usesOf(kid.id)]).toEqual([0, 1]);
  });

  it.each([FOOD, TOY])('R99: the same command ten times at once is done once, %s', async (item) => {
    const { kid, other, phone } = await giver();
    const { id } = await seedBaby(other.id, hungry);
    const commandId = newCommandId();

    const answers = await Promise.all(
      Array.from({ length: 10 }, async () =>
        (await sendGift(phone, id, item, { commandId })).text(),
      ),
    );

    expect(new Set(answers).size).toBe(1);
    expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([1, 1]);
    expect(await typesOf()).toEqual(['interaction.gift']);
  });

  it('R94: once it rests, the retry finds nothing', async () => {
    const { other, phone, phoneOf } = await giver();
    const { id } = await seedAdult(other.id, hungry);
    await seedBaby(other.id);
    const commandId = newCommandId();
    await gifted(await sendGift(phone, id, FOOD, { commandId }));
    expect((await sendToRest(await phoneOf('other'), id)).status).toBe(200);

    expect(await outcome(await sendGift(phone, id, FOOD, { commandId }))).toBe('not_found');
  });

  it.each([FOOD, TOY])('R96: the last unit from two devices, %s', async (item) => {
    const { kid, other, phone } = await giver(1);
    const [one, another] = [await seedBaby(other.id, hungry), await seedBaby(other.id, hungry)];
    const slow = overtaken(phone, async () => gifted(await sendGift(phone, another.id, item)));

    expect(await outcome(await sendGift(slow.phone, one.id, item))).toBe('state_changed no_item');

    expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([0, 1]);
    expect(await rowById('carogotchis', one.id)).toEqual(one);
  });

  it.each([
    [FOOD, 'feed'],
    [TOY, 'play'],
  ] as const)(
    'R97: the last unit, spent meanwhile on their own, %s: only its guard stops it',
    async (item, action) => {
      const { kid, other, phone } = await giver(1);
      const { id } = await seedBaby(other.id, hungry);
      const own = await seedBaby(kid.id, hungry);
      const slow = overtaken(phone, () => takeCareWith(phone, own.id, action, item));

      expect(await outcome(await sendGift(slow.phone, id, item))).toBe('state_changed no_item');

      expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([0, 0]);
      expect(await stacksOf(other.id)).toEqual([]);
    },
  );

  it.each([FOOD, TOY])('R98: ten at once, each to another one, are one, %s', async (item) => {
    const { kid, other, phone } = await giver(10);
    const ids = await seedMany(other.id, 10, TEST_NOW, { stage: 'baby', ...hungry });

    const outcomes = await Promise.all(
      ids.map(async (id) => outcome(await sendGift(phone, id, item))),
    );

    expect(outcomes.sort()).toEqual([...Array(9).fill('daily_limit_reached'), 'ok']);
    expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([9, 1]);
    expect(await typesOf()).toEqual(['interaction.gift']);
  });

  it('R100, R101: it is healed meanwhile, and the medicine is kept', async () => {
    const { kid, other, tutor, phone, phoneOf } = await giver();
    const { id } = await seedSick(other.id, { sick_help_count: 2 });
    const theirs = await phoneOf('tutor');
    const slow = overtaken(phone, async () =>
      expect(await outcome(await sendHelp(theirs, id))).toBe('ok'),
    );

    expect(await outcome(await sendGift(slow.phone, id, MEDICINE))).toBe('state_changed not_sick');

    expect([await left(kid.id, MEDICINE), await usesOf(kid.id)]).toEqual([2, 0]);
    const recoveries = (await rows('activity')).filter(
      ({ type }) => type === 'carogotchi.recovered',
    );
    expect(recoveries).toMatchObject([{ actor_member_id: tutor.id }]);
  });

  it('R102: its owner feeds it meanwhile, and the gift is judged again', async () => {
    const { kid, other, phone, phoneOf } = await giver();
    const { id } = await seedBaby(other.id, { ...hungry, food: 0, wellbeing: 'sick' });
    const owner = await phoneOf('other');
    const slow = overtaken(phone, () => takeCare(owner, id, 'feed'));

    expect((await gifted(await sendGift(slow.phone, id, 'galleta'))).carogotchi.stats.food).toBe(
      2880 + 2880,
    );
    expect(await left(kid.id, 'galleta')).toBe(1);
  });

  it('R103: a toy, while its owner spends the same one: both are done', async () => {
    const { other, phone, phoneOf } = await giver();
    await seedStack(other.id, TOY, 1);
    const { id } = await seedBaby(other.id, hungry);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, async () =>
      expect(await outcome(await takeCareWith(owner, id, 'play', TOY))).toBe('ok'),
    );

    expect(await outcome(await sendGift(slow.phone, id, TOY))).toBe('ok');

    expect(slow.guardedBatches()).toBe(1);
    expect(await left(other.id, TOY)).toBe(1);
  });

  describe.each([FOOD, TOY])('with %s', (item) => {
    it.each([
      ['R105: its owner', 'other', 'not_found'],
      ['R106: who gives', 'kid', 'unauthenticated'],
    ] as const)('%s is retired before the batch', async (_name, who, expected) => {
      const { kid, world, other, phone } = await giver();
      const { id } = await seedAdult(other.id, hungry);
      const slow = overtaken(phone, () => retiredByAdmin(world, world[who].id));

      expect(await outcome(await sendGift(slow.phone, id, item))).toBe(expected);

      expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([2, 0]);
      expect(await stacksOf(other.id)).toEqual([]);
      expect(await rows('command_receipts')).toEqual([]);
    });

    it.each([
      ['R105: its owner', 'other', 'not_found'],
      ['R106: who gives', 'kid', 'unauthenticated'],
    ] as const)('%s, and only their guard stops it', async (_name, who, expected) => {
      const { kid, world, other, phone } = await giver();
      const pet = await seedAdult(other.id, hungry);
      // As the last attempt of a retirement leaves it (D-E02-27).
      const slow = overtaken(phone, () =>
        update('members', world[who].id, { status: 'retired', pin_hmac: null, pin_salt: null }),
      );

      expect(await outcome(await sendGift(slow.phone, pet.id, item))).toBe(expected);

      expect(await rowById('carogotchis', pet.id)).toEqual(pet);
      expect([await left(kid.id, item), await usesOf(kid.id)]).toEqual([2, 0]);
      expect(await stacksOf(other.id)).toEqual([]);
    });
  });

  it.each([
    [FOOD, 'not_found'],
    [TOY, 'ok'],
  ])('R107: it goes to rest before the batch, with %s', async (item, expected) => {
    const { other, phone, phoneOf } = await giver();
    const { id } = await seedAdult(other.id, hungry);
    await seedBaby(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, async () =>
      expect((await sendToRest(owner, id)).status).toBe(200),
    );

    expect(await outcome(await sendGift(slow.phone, id, item))).toBe(expected);

    expect(await rowById('carogotchis', id)).toMatchObject({ resting: 1, food: 3000 });
    expect(await left(other.id, TOY)).toBe(item === TOY ? 1 : undefined);
  });

  it('R73: it changes between the permission and the read of a toy: it is judged again', async () => {
    const { other, phone } = await giver();
    const { id } = await seedBaby(other.id, { ...EMPTY, wellbeing: 'sick' });
    // The first read is that of the permission.
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => update('carogotchis', id, { ...FULL, version: 2 }),
    );

    const body = await gifted(await sendGift(slow.phone, id, TOY));

    expect(body.carogotchi).toMatchObject({ version: 2, stats: { food: 7200 } });
  });

  it('R73: it goes to rest between the permission and the read: there is no such one', async () => {
    const { kid, other, phone, phoneOf } = await giver();
    const { id } = await seedAdult(other.id);
    await seedBaby(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => sendToRest(owner, id),
    );

    expect(await outcome(await sendGift(slow.phone, id, TOY))).toBe('not_found');

    expect([await left(kid.id, TOY), await usesOf(kid.id)]).toEqual([2, 0]);
  });

  it('R95: after three attempts it is a conflict, which saves nothing and can be sent again', async () => {
    const { kid, other, phone } = await giver();
    const { id } = await seedSick(other.id);
    let version = 1;
    const slow = overtaken(
      phone,
      () => {
        version += 1;
        return update('carogotchis', id, { version });
      },
      false,
    );
    const commandId = newCommandId();

    expect(await outcome(await sendGift(slow.phone, id, FOOD, { commandId }))).toBe('conflict');
    expect(slow.guardedBatches()).toBe(3);
    expect([await left(kid.id, FOOD), await usesOf(kid.id)]).toEqual([2, 0]);

    expect(await outcome(await sendGift(phone, id, FOOD, { commandId }))).toBe('ok');
  });
});
