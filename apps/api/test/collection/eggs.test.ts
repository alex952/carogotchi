/** The egg of a streak and that of a growth: its row, its fact, its answer and its draw (AD-73). */
import { species } from '@caromagotchi/content/data';
import { careResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  answer,
  factTypes,
  kidAtHome,
  listed,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import type { Browser } from '../support/browser';
import { factLines, MINUTE, NEGLECT } from '../support/care';
import {
  DAILY_MAX,
  evolve,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  hatch,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedEvolveEgg,
  seedGrownBaby,
  seedReadyEgg,
  seedStreak,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows, update } from '../support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { clanDay, newFact } from '../support/seams';
import {
  DAY,
  eggFacts,
  eggSpecies,
  eggsOf,
  expectRefusal,
  HOME_MAX,
  kept,
  NOW,
  overtaken,
  recorded,
  seedDaysInARow,
  streakOf,
  tableOf,
} from './setup';

beforeEach(resetDatabase);

const TODAY = clanDay(NOW);
const UUID = /^[0-9a-f-]{36}$/;
const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 } as const;

/** Each way to win one, on a Carogotchi that is about to. */
const OCCASIONS = [
  {
    reason: 'streak',
    async seeded(memberId: string) {
      const pet = await seedBaby(memberId, HUNGRY);
      await seedDaysInARow(memberId, 2, NOW);
      return pet;
    },
    send: (phone: Browser, id: string, commandId?: string) =>
      takeCare(phone, id, 'feed', commandId),
    keyOf: (memberId: string, _: string) => `streak:${memberId}:${TODAY}`,
    facts: ['care.performed'],
  },
  {
    reason: 'evolve',
    async seeded(memberId: string) {
      const pet = await seedGrownBaby(memberId, HUNGRY);
      await forgetEvolveEgg(pet.id);
      return pet;
    },
    send: evolve,
    keyOf: (_: string, carogotchiId: string) => `evolve-egg:${carogotchiId}`,
    facts: ['carogotchi.evolved'],
  },
] as const;

type Occasion = (typeof OCCASIONS)[number];

/** The kid and one that is about to give an egg, whose items have been won already. */
async function about({ seeded, send, keyOf }: Pick<Occasion, 'seeded' | 'send' | 'keyOf'>) {
  const context = await kidAtHome();
  const pet = await seeded(context.kid.id);
  return {
    ...context,
    pet,
    key: keyOf(context.kid.id, pet.id),
    win: (commandId?: string) => send(context.phone, pet.id, commandId),
  };
}

const grantedBy = async (response: Response) =>
  (await success(response)).body.granted as { kind: string; speciesId?: string }[];

describe.each(OCCASIONS)('the egg of «$reason»', (occasion) => {
  const { reason } = occasion;

  it('E05-REQ-37, E05-REQ-38, E05-REQ-39: is one row that waits, without a Carogotchi', async () => {
    const { win, kid, key } = await about(occasion);

    await success(await win());

    expect(await eggsOf(kid.id)).toEqual([
      {
        id: expect.stringMatching(UUID),
        grant_key: key,
        member_id: kid.id,
        kind: 'egg',
        content_id: eggSpecies(0),
        reason,
        status: 'pending',
        carogotchi_id: null,
        clan_day: TODAY,
        created_at: NOW,
        delivered_at: null,
        version: 1,
      },
    ]);
    expect(await rows('carogotchis'), 'no Carogotchi is born yet').toHaveLength(1);
  });

  it('E05-REQ-39 (D-E05-17): is told by the last fact, of nobody but its Member', async () => {
    const { win, kid } = await about(occasion);

    await success(await win());

    expect(await factTypes()).toEqual([...occasion.facts, 'egg.granted']);
    expect((await facts()).at(-1)).toEqual({
      seq: expect.any(Number),
      id: expect.stringMatching(UUID),
      type: 'egg.granted',
      actor_member_id: kid.id,
      actor_family_id: kid.family_id,
      carogotchi_id: null,
      other_carogotchi_id: null,
      owner_member_id: kid.id,
      owner_family_id: kid.family_id,
      origin: 'normal',
      clan_day: TODAY,
      occurred_at: NOW,
      recorded_at: NOW,
      payload: { speciesId: eggSpecies(0), reason },
    });
  });

  it('E05-REQ-40, E05-REQ-41 (D-E05-40): is in the answer, and the list then has the same', async () => {
    const { win, kid, phone } = await about(occasion);

    const granted = await grantedBy(await win());

    const [row] = await eggsOf(kid.id);
    const egg = { grantId: row?.id, speciesId: eggSpecies(0), reason };
    expect(granted).toStrictEqual([{ kind: 'egg', ...egg }]);
    expect((await listed(phone)).pendingEggs).toEqual([egg]);
  });

  it('E05-REQ-39: is dated as the other facts, and granted on the day of `now`', async () => {
    const { win, kid, pet, key } = await about(occasion);
    // It has lived until tomorrow: the clock of another device was ahead.
    await update('carogotchis', pet.id, { last_updated_at: NOW + DAY });

    await success(await win());

    const lines = await factLines();
    expect(new Set(lines.map(({ at, recorded: saved }) => `${at} ${saved}`))).toEqual(
      new Set([`${NOW + DAY} ${NOW}`]),
    );
    expect(await eggsOf(kid.id)).toMatchObject([
      { grant_key: key, clan_day: TODAY, created_at: NOW },
    ]);
  });

  it.each([
    ['three of them', [seedAdult, seedAdult]],
    ['a baby and two eggs', [seedCarogotchi, seedCarogotchi]],
    // Nothing leaves so many.
    ['four', [seedAdult, seedAdult, seedAdult]],
  ])('E05-REQ-39 (D-E05-07): with %s at home it is granted all the same', async (_, others) => {
    const { win, kid } = await about(occasion);
    const streak = await streakOf(kid.id);
    for (const seed of others) await seed(kid.id);
    expect(await streakOf(kid.id)).toEqual(streak);
    expect((await rows('carogotchis')).length).toBeGreaterThanOrEqual(HOME_MAX);

    expect(await grantedBy(await win())).toMatchObject([{ kind: 'egg', reason }]);

    expect(await eggsOf(kid.id)).toMatchObject([{ status: 'pending' }]);
  });

  it('E05-REQ-40, E05-REQ-38: the same command again, a day later too, answers the same and gives no other', async () => {
    const { win, phone } = await about(occasion);
    const commandId = newCommandId();
    const first = await success(await win(commandId));
    const before = await kept();
    phone.app.seed.value = 99;

    expect(await answer(await win(commandId))).toEqual(first);
    phone.app.clock.advance(DAY);
    expect(await answer(await win(commandId))).toEqual(first);

    expect(await kept()).toEqual(before);
    expect(JSON.parse(String((await rows('command_receipts'))[0]?.response))).toEqual(first.body);
  });

  it('E05-REQ-40: a receipt of before E05, or of before E04, is answered as it was saved', async () => {
    const { win, kid } = await about(occasion);
    const commandId = newCommandId();
    const { body } = await success(await win(commandId));
    await testEnv.DB.prepare("DELETE FROM grants WHERE kind = 'egg' AND status = 'pending'").run();
    const { granted: _, ...older } = body;

    for (const old of [{ ...body, granted: [{ kind: 'item', itemId: 'baya' }] }, older]) {
      await testEnv.DB.prepare('UPDATE command_receipts SET response = ?')
        .bind(JSON.stringify(old))
        .run();
      const before = await kept();

      expect((await success(await win(commandId))).body).toEqual(old);

      expect(await kept()).toEqual(before);
    }
    expect(await eggsOf(kid.id)).toEqual([]);
    if (reason === 'streak') expect(careResponseSchema.parse(older).granted).toBeUndefined();
  });

  it('D-E05-19: with its key granted already there is no egg, no draw and no fact', async () => {
    const { win, kid, pet, key } = await about(occasion);
    await seedEvolveEgg(kid.id, pet.id);
    await testEnv.DB.prepare('UPDATE grants SET grant_key = ? WHERE grant_key = ?')
      .bind(key, `evolve-egg:${pet.id}`)
      .run();
    const before = await rows('grants');

    expect(await grantedBy(await win())).toEqual([]);

    expect(await rows('grants')).toEqual(before);
    expect(await factTypes()).toEqual(occasion.facts);
    // What gave it goes on: the day counts and the baby grows.
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect((await streakOf(kid.id))?.current).toBe(reason === 'streak' ? 3 : 1);
  });

  it('E05-REQ-39: at the limit of the day nothing is granted, and the next day it is', async () => {
    const { win, kid, phone } = await about(occasion);
    await seedUsage(kid.id, DAILY_MAX);
    const before = await kept();

    await expectEnvelope(await win(), 409, 'daily_limit_reached');

    expect(await kept()).toEqual(before);
    await testEnv.DB.prepare('DELETE FROM daily_usage').run();
    await seedUsage(kid.id, DAILY_MAX - 1);
    expect(await grantedBy(await win())).toMatchObject([{ kind: 'egg' }]);
    expect(phone.app.clock.now()).toBe(NOW);
    expect(await usageOf(kid.id)).toMatchObject([{ count: DAILY_MAX }]);
  });
});

describe('the batch of a care', () => {
  it('E05-REQ-34, E05-REQ-37: with everything at once: its guards, its statements and its facts, in order', async () => {
    const { phone, kid } = await kidAtHome();
    const pet = await seedBaby(kid.id, HUNGRY);
    await forgetItemGrants(kid.id);
    await seedStack(kid.id, 'pelota', 1);
    await seedStreak(kid.id, { current: 6, last_day: clanDay(NOW - DAY) });
    await update('carogotchis', pet.id, { version: 5 });
    await testEnv.DB.prepare('UPDATE streaks SET version = 9').run();
    const seen = recorded(phone);

    const granted = await grantedBy(await takeCareWith(seen.phone, pet.id, 'play', 'pelota'));

    expect(granted.map(({ kind }) => kind)).toEqual(['item', 'item', 'egg']);
    expect(seen.batches).toHaveLength(1);
    const [batch] = seen.batches;
    expect(batch?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'versionIs', table: 'carogotchis', id: pet.id, version: 5 },
      { name: 'itemQuantityAtLeast', memberId: kid.id, itemId: 'pelota', min: 1 },
      { name: 'versionIs', table: 'streaks', id: kid.id, version: 9 },
      {
        name: 'usageBelow',
        memberId: kid.id,
        usageType: 'command',
        clanDay: TODAY,
        max: DAILY_MAX,
      },
    ]);
    expect(batch?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'item_stacks',
      'grants',
      'item_stacks',
      'grants',
      'item_stacks',
      'streaks',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(batch?.facts?.map(({ type }) => type)).toEqual([
      'care.performed',
      'item.used',
      'item.granted',
      'item.granted',
      'egg.granted',
    ]);
    expect(await streakOf(kid.id)).toMatchObject({ current: 7, best: 7, version: 10 });
  });

  it('D-E05-18: the first care of a Member writes their row without a guard', async () => {
    const { phone, kid } = await kidAtHome();
    const pet = await seedBaby(kid.id, HUNGRY);
    await forgetStreak(kid.id);
    const seen = recorded(phone);

    await success(await takeCare(seen.phone, pet.id, 'feed'));

    expect(seen.batches).toHaveLength(1);
    expect(seen.batches[0]?.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'versionIs',
      'usageBelow',
    ]);
    expect(seen.batches[0]?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'streaks',
      'daily_usage',
      'command_receipts',
    ]);
  });

  it('E05-REQ-39: what time had done to it is told first, and the egg last', async () => {
    const { phone, kid } = await kidAtHome();
    const pet = await seedBaby(kid.id);
    await forgetItemGrants(kid.id);
    const now = NOW + 3360 * MINUTE;
    await seedDaysInARow(kid.id, 2, now);
    phone.app.clock.advance(3360 * MINUTE);

    await success(await takeCare(phone, pet.id, 'feed'));

    expect(await factLines()).toMatchObject([
      { type: 'carogotchi.became_sad', at: NEGLECT.sad(NOW).occurredAt },
      { type: 'carogotchi.became_sick', at: NEGLECT.sick(NOW).occurredAt },
      { type: 'care.performed', at: now },
      { type: 'item.granted', at: now },
      { type: 'egg.granted', at: now, payload: { reason: 'streak' } },
    ]);
  });
});

describe('the batch of a growth', () => {
  it('E05-REQ-38: its item and then its egg, with the guards of before', async () => {
    const { phone, kid } = await kidAtHome();
    const pet = await seedGrownBaby(kid.id);
    await forgetItemGrants(kid.id);
    await forgetEvolveEgg(pet.id);
    // A day that would give one does not: growing is no care.
    const streak = await seedDaysInARow(kid.id, 2, NOW);
    const seen = recorded(phone);

    const granted = await grantedBy(await evolve(seen.phone, pet.id));

    expect(granted).toMatchObject([{ kind: 'item' }, { kind: 'egg', reason: 'evolve' }]);
    expect(seen.batches).toHaveLength(1);
    expect(seen.batches[0]?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'versionIs', table: 'carogotchis', id: pet.id, version: 1 },
      {
        name: 'usageBelow',
        memberId: kid.id,
        usageType: 'command',
        clanDay: TODAY,
        max: DAILY_MAX,
      },
    ]);
    expect(seen.batches[0]?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'grants',
      'item_stacks',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(await factTypes()).toEqual(['carogotchi.evolved', 'item.granted', 'egg.granted']);
    expect(await streakOf(kid.id)).toEqual(streak);
  });

  it('E05-REQ-38: each one gives its own, once', async () => {
    const { phone, kid } = await kidAtHome();
    const pets = [await seedGrownBaby(kid.id), await seedGrownBaby(kid.id)];
    for (const { id } of pets) await forgetEvolveEgg(id);

    for (const { id } of pets) {
      expect(await grantedBy(await evolve(phone, id))).toMatchObject([{ reason: 'evolve' }]);
      await expectRefusal(() => evolve(phone, id), 'not_baby');
    }

    expect((await eggsOf(kid.id)).map((row) => row.grant_key).sort()).toEqual(
      pets.map(({ id }) => `evolve-egg:${id}`).sort(),
    );
  });

  it('E05-REQ-38: one that is not ready gives nothing, and neither does a birth', async () => {
    const { phone, kid } = await kidAtHome();
    const [baby, egg] = [await seedBaby(kid.id), await seedReadyEgg(kid.id)];
    for (const { id } of [baby, egg]) await forgetEvolveEgg(id);

    await expectRefusal(() => evolve(phone, baby.id), 'not_ready');
    expect(await grantedBy(await hatch(phone, egg.id))).toEqual([]);

    expect(await eggsOf(kid.id)).toEqual([]);
    expect(await eggFacts()).toEqual([]);
  });
});

describe('the draw (E05-REQ-29, E05-REQ-80)', () => {
  const SEEDS = [0, 23, 24, 71, 72, 82, 83, 93, 94, 99, 4_294_967_295];

  it.each(SEEDS)(
    'E05-REQ-29, E05-REQ-80: the seed %i, after 0, 1 and 2 items and in a growth',
    async (seed) => {
      const { phone, kid } = await kidAtHome();
      phone.app.seed.value = seed;
      const found: unknown[] = [];
      for (const [action, items] of [
        ['feed', 0],
        ['feed', 1],
        ['play', 2],
      ] as const) {
        const pet = await seedBaby(kid.id, HUNGRY);
        await seedDaysInARow(kid.id, 2, NOW);
        if (items > 0) await forgetItemGrants(kid.id);
        await testEnv.DB.prepare("DELETE FROM grants WHERE status = 'pending'").run();
        const granted = await grantedBy(await takeCare(phone, pet.id, action));
        expect(granted.map(({ kind }) => kind)).toEqual([...Array(items).fill('item'), 'egg']);
        found.push(granted.at(-1)?.speciesId);
      }
      for (const items of [0, 1]) {
        const pet = await seedGrownBaby(kid.id);
        await forgetEvolveEgg(pet.id);
        if (items > 0) await forgetItemGrants(kid.id);
        const granted = await grantedBy(await evolve(phone, pet.id));
        expect(granted).toHaveLength(items + 1);
        found.push(granted.at(-1)?.speciesId);
      }

      expect(found).toEqual([0, 1, 2, 0, 1].map((items) => eggSpecies(seed, items)));
    },
  );

  it('E05-REQ-80: a play whose first item was won already advances the seed once', async () => {
    const { phone, kid } = await kidAtHome();
    phone.app.seed.value = 23;
    const pet = await seedBaby(kid.id, HUNGRY);
    await testEnv.DB.prepare("DELETE FROM grants WHERE reason = 'play_day'").run();
    await seedDaysInARow(kid.id, 2, NOW);

    const granted = await grantedBy(await takeCare(phone, pet.id, 'play'));

    // With 0 or 2 draws before it, 23 gives another one.
    expect(new Set([0, 1, 2].map((items) => eggSpecies(23, items))).size).toBe(3);
    expect(granted).toMatchObject([{ kind: 'item' }, { speciesId: eggSpecies(23, 1) }]);
  });

  it('E05-REQ-29: a Species that they have already can come again', async () => {
    const { phone, kid } = await kidAtHome();
    const pet = await seedGrownBaby(kid.id, { ...HUNGRY, species_id: eggSpecies(0) });
    await forgetEvolveEgg(pet.id);
    await seedDaysInARow(kid.id, 2, NOW);

    await success(await takeCare(phone, pet.id, 'feed'));
    await success(await evolve(phone, pet.id));

    expect((await eggsOf(kid.id)).map((row) => row.content_id)).toEqual([
      eggSpecies(0),
      eggSpecies(0),
    ]);
  });
});

describe('a Species that is retired', () => {
  const catalogue = [...species];
  afterEach(() => {
    species.splice(0, Number.POSITIVE_INFINITY, ...catalogue);
  });

  it.each(OCCASIONS)('E05-REQ-29: does not come out of a $reason, nor weigh', async (occasion) => {
    // The content that the app reads too: it is the same module.
    species.splice(0, 1, { ...(species[0] as (typeof species)[number]), retired: true });
    for (const seed of [0, 23, 24, 75, 76, 99]) {
      await resetDatabase();
      const { win, phone } = await about(occasion);
      phone.app.seed.value = seed;

      const [egg] = await grantedBy(await win());

      expect(egg?.speciesId, `seed ${seed}`).toBe(eggSpecies(seed));
      expect(egg?.speciesId).not.toBe(catalogue[0]?.id);
    }
  });
});

describe('a new attempt', () => {
  it('E05-REQ-45, E05-REQ-80: draws the same with the same seed', async () => {
    const { phone, kid } = await kidAtHome();
    phone.app.seed.value = 72;
    const pet = await seedBaby(kid.id, HUNGRY);
    await seedDaysInARow(kid.id, 2, NOW);
    // The first batch is refused by its guard: it has changed in between.
    const slow = overtaken(phone, () => update('carogotchis', pet.id, { version: 2 }));

    const granted = await grantedBy(await takeCare(slow.phone, pet.id, 'feed'));

    expect(slow.guardedBatches()).toBe(2);
    expect(granted).toMatchObject([{ speciesId: eggSpecies(72) }]);
    expect(await eggsOf(kid.id)).toHaveLength(1);
  });
});

describe('the fact (D-E05-17)', () => {
  const person = { memberId: crypto.randomUUID(), familyId: crypto.randomUUID() };
  const fact = (carogotchiId: string | null, reason: string) =>
    newFact({
      type: 'egg.granted',
      // Any text on purpose: the schema has to refuse it.
      payload: { speciesId: 'invented', reason: reason as 'streak' },
      actor: person,
      owner: person,
      carogotchiId,
      origin: 'normal',
      occurredAt: NOW,
      recordedAt: NOW,
    });

  it('E05-REQ-39: has no Carogotchi while the egg waits', () => {
    expect(fact(null, 'streak')).toMatchObject({ carogotchiId: null, otherCarogotchiId: null });
  });

  it('D-E05-17: its reasons are three and no other, although the answers leave them open', async () => {
    for (const reason of ['adoption', 'streak', 'evolve']) {
      expect(fact(null, reason).payload).toEqual({ speciesId: 'invented', reason });
    }
    for (const reason of ['friendship', '', 'STREAK']) expect(() => fact(null, reason)).toThrow();
  });
});
