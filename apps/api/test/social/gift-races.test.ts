/**
 * «Twice, and at once» of CONTRACTS-6.3.md (R93 to R108). `overtaken` places another command between the
 * read of one and its batch; `Promise.all` sends several at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { clockOf, DAY, kept, MINUTE, NOW, overtaken, setUp, stats } from '../collection/setup';
import { answerOf, sameBrowser } from '../support/admin';
import { cared, expectStateChanged, success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  type CarogotchiSeed,
  hatch,
  newCommandId,
  seedAdult,
  seedBaby,
  seedReadyEgg,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rowById, rows, update } from '../support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { retireMember } from '../support/retirement';
import {
  emoted,
  emoteFacts,
  factsOfType,
  gifted,
  giftFacts,
  held,
  helped,
  LIMITS,
  outcomeOf,
  pageOf,
  seedNeedy,
  seedSick,
  sendEmote,
  sendGift,
  sendHelp,
  TOYS,
  told,
  usesOf,
} from '../support/social';
import { hookedStore } from '../support/store-hooks';

beforeEach(resetDatabase);

/** The kid, with those items, and one of the other Family that is sick, with nothing left. */
async function neighbours(items: Record<string, number> = {}, seed: CarogotchiSeed = {}) {
  const context = await setUp();
  const { kid, other } = context.world;
  const pet = await seedSick(other.id, seed);
  for (const [itemId, quantity] of Object.entries(items)) await seedStack(kid.id, itemId, quantity);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}
type World = Awaited<ReturnType<typeof neighbours>>['world'];

const petRow = (id: string) => rowById('carogotchis', id);
const recoveries = () => factsOfType('carogotchi.recovered');
const count = (outcomes: string[], one: string) => outcomes.filter((each) => each === one).length;

/** Ten of the Clan, of the four that are not the kid, each of which takes any food. */
async function tenPets(world: World) {
  const owners = [world.other, world.otherTutor, world.tutor, world.admin];
  const pets = [];
  for (let at = 0; at < 10; at += 1) {
    pets.push(await seedNeedy((owners[at % owners.length] as { id: string }).id));
  }
  return pets;
}

type Changes = Parameters<typeof sendEmote>[3];
interface Command {
  readonly name: string;
  readonly send: (phone: Browser, id: string, more?: Changes) => Promise<Response>;
  /** Its type of use. */
  readonly type: 'gift' | 'emote';
  /** What is left of the item, once it has been given. */
  readonly spent: Record<string, number>;
}
const ITEMS = { baya: 2, tirita: 2, pelota: 2 };
const giftOf = (itemId: keyof typeof ITEMS): Command => ({
  name: `a gift of «${itemId}»`,
  send: (phone, id, more) => sendGift(phone, id, itemId, more),
  type: 'gift',
  spent: { ...ITEMS, [itemId]: 1 },
});
const EMOTE: Command = {
  name: 'an Emote',
  send: (phone, id, more) => sendEmote(phone, id, 'animo', more),
  type: 'emote',
  spent: ITEMS,
};
const FOOD = giftOf('baya');
const MEDICINE = giftOf('tirita');
const TOY = giftOf('pelota');
const ALL = [FOOD, MEDICINE, TOY, EMOTE];

const factsOfBoth = async () => [...(await giftFacts()), ...(await emoteFacts())];

describe.each(ALL)('$name twice (R93, R94, R99)', ({ send, type, spent }) => {
  it('E06-REQ-78: one after another: the saved answer, without units, healed, asleep and on another day', async () => {
    const { world, pet, phone } = await neighbours(ITEMS);
    const command = { commandId: newCommandId() };
    const first = await success(await send(phone, pet.id, command));
    for (const id of ['baya', 'tirita', 'pelota']) {
      await setStack(world.kid.id, id, 0);
    }
    await update('carogotchis', pet.id, { ...stats(7200, 7200, 7200, 100), asleep: 1 });
    const before = await kept();

    for (const ahead of [0, 5 * MINUTE, DAY]) {
      const again = await send(clockOf(phone, ahead), pet.id, command);
      expect((await success(again)).body).toStrictEqual(first.body);
    }

    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
  });

  it('E06-REQ-78: overtaken by its twin: the same answer, one unit, one use and one effect', async () => {
    const { world, pet, phone } = await neighbours(ITEMS);
    const command = { commandId: newCommandId() };
    let first: unknown;
    let before: unknown;
    const slow = overtaken(phone, async () => {
      first = (await success(await send(phone, pet.id, command))).body;
      before = await kept();
    });

    const second = await success(await send(slow.phone, pet.id, command));

    expect(first).toBeDefined();
    expect(second.body).toStrictEqual(first);
    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
    expect(await held(world.kid.id)).toEqual(spent);
  });

  it('E06-REQ-78 (R99): ten at once: one use, one fact, one receipt and one unit', async () => {
    const { world, pet, phone } = await neighbours(ITEMS);
    const command = { commandId: newCommandId() };

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => send(phone, pet.id, command)),
    );

    const bodies = [];
    for (const response of answers) bodies.push((await success(response)).body);
    for (const body of bodies) expect(body).toStrictEqual(bodies[0]);
    expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
    expect(await factsOfBoth()).toHaveLength(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await held(world.kid.id)).toEqual(spent);
  });

  it('E06-REQ-78 (R93): the same `commandId` for something else is validation_failed', async () => {
    const { world, pet, phone } = await neighbours(ITEMS);
    const second = await seedSick(world.other.id);
    const command = { commandId: newCommandId() };
    await success(await send(phone, pet.id, command));
    const before = await kept();

    const isGift = type === 'gift';
    for (const sent of [
      isGift
        ? await sendGift(phone, pet.id, 'sopa', command)
        : await sendEmote(phone, pet.id, 'risa', command),
      isGift
        ? await sendEmote(phone, pet.id, 'hola', command)
        : await sendGift(phone, pet.id, 'baya', command),
      await send(phone, pet.id, { ...command, memberId: world.tutor.id }),
      await send(phone, second.id, command),
      await sendHelp(phone, pet.id, 'feed', command),
    ]) {
      expect(await told(sent)).toEqual({
        status: 422,
        code: 'validation_failed',
        details: { fields: ['commandId'] },
      });
    }

    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-78 (R93): of another Member, the same `commandId` is another one', async () => {
    const { world, pet, phone, phoneOf, clock } = await neighbours(ITEMS);
    // For whoever comes second it is sick and hungry again, a minute later.
    for (const itemId of Object.keys(ITEMS)) await seedStack(world.tutor.id, itemId, 2);
    const command = { commandId: newCommandId() };

    await success(await send(phone, pet.id, command));
    await update('carogotchis', pet.id, { ...stats(0, 0, 0, 0), wellbeing: 'sick' });
    clock.advance(MINUTE);
    await success(await send(await phoneOf('tutor'), pet.id, command));

    expect(await usesOf(world.tutor.id)).toEqual({ [type]: 1 });
    expect(await held(world.tutor.id)).toEqual(spent);
    expect(await factsOfBoth()).toHaveLength(2);
  });

  it.each(['rests', 'is of a retired Member'])(
    'E06-REQ-78 (R94, D-E06-14): it %s: not_found, although it was done',
    async (how) => {
      const { world, phoneOf, retire } = await setUp();
      for (const [id, quantity] of Object.entries(ITEMS))
        await seedStack(world.kid.id, id, quantity);
      await seedAdult(world.other.id);
      const pet = await seedAdult(world.other.id, { ...stats(0, 0, 0, 0), wellbeing: 'sick' });
      const phone = await phoneOf('kid');
      const command = { commandId: newCommandId() };
      await success(await send(phone, pet.id, command));
      if (how === 'rests') await success(await sendToRest(await phoneOf('other'), pet.id));
      else await retire(world.other.id);
      const before = await kept();

      expect(await answerOf(await send(phone, pet.id, command))).toBe('404 not_found');

      expect(await kept()).toEqual(before);
      expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
      expect(await held(world.kid.id)).toEqual(spent);
    },
  );
});

/** Changes a stack, whose key has two columns. */
async function setStack(memberId: string, itemId: string, quantity: number) {
  await testEnv.DB.prepare(
    'UPDATE item_stacks SET quantity = ? WHERE member_id = ? AND item_id = ?',
  )
    .bind(quantity, memberId, itemId)
    .run();
}

describe('three attempts (R95)', () => {
  it.each([FOOD, MEDICINE])(
    'E06-REQ-71: $name: then `conflict`, with nothing saved, and the same `commandId` works',
    async ({ send, spent }) => {
      const { world, pet, phone } = await neighbours(ITEMS);
      let version = 1;
      const slow = overtaken(
        phone,
        async () => {
          version += 1;
          await update('carogotchis', pet.id, { version });
        },
        false,
      );
      const command = { commandId: newCommandId() };
      const { carogotchis: _, ...before } = await kept();

      expect(await answerOf(await send(slow.phone, pet.id, command))).toBe('409 conflict');

      expect(slow.guardedBatches()).toBe(3);
      expect(await kept()).toMatchObject(before);
      expect(await petRow(pet.id)).toEqual({ ...pet, version: 4 });

      await gifted(await send(phone, pet.id, command));
      expect(await usesOf(world.kid.id)).toEqual({ gift: 1 });
      expect(await held(world.kid.id)).toEqual(spent);
    },
  );

  it.each([TOY, EMOTE])(
    'E06-REQ-71, E06-REQ-73: $name: a change of the Carogotchi before the batch is not in its way',
    async ({ send, type }) => {
      const { world, pet, phone } = await neighbours(ITEMS);
      const slow = overtaken(phone, () =>
        update('carogotchis', pet.id, { food: 5000, version: 2 }),
      );

      await success(await send(slow.phone, pet.id));

      expect(slow.guardedBatches()).toBe(1);
      expect(await petRow(pet.id)).toEqual({ ...pet, food: 5000, version: 2 });
      expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
    },
  );

  it.each([FOOD, TOY, EMOTE])(
    'R73 (D-E06-70): $name: it changes after the permission: another attempt, over what it is now',
    async ({ send, type }) => {
      const { pet, phone } = await neighbours(ITEMS);
      const slow = overtaken(
        phone,
        async () => undefined,
        true,
        () => update('carogotchis', pet.id, { hygiene: 4000, asleep: 0, version: 2 }),
      );

      const { body } = await success(await send(slow.phone, pet.id));

      expect(slow.guardedBatches(), 'the first attempt sends no batch').toBe(1);
      if (type === 'gift') expect(body.carogotchi).toMatchObject({ stats: { hygiene: 4000 } });
    },
  );

  it('R73: an Emote whose Carogotchi falls asleep after the permission says it in the uses', async () => {
    const { pet, phone } = await neighbours();
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => update('carogotchis', pet.id, { asleep: 1, version: 2 }),
    );

    const { interactions } = await emoted(await sendEmote(slow.phone, pet.id));

    expect(interactions.help.kinds.feed).toBe('asleep');
  });
});

describe('the last unit', () => {
  it.each([
    ['the same one', true],
    ['another one', false],
  ])(
    'E06-REQ-69, E06-REQ-87 (R96): given from two devices to %s: 200 and `no_item`',
    async (_, same) => {
      for (const itemId of ['baya', 'tirita', 'pelota']) {
        await resetDatabase();
        const { world, pet, phone } = await neighbours({ [itemId]: 1 });
        const second = same ? pet : await seedSick(world.tutor.id);
        let before: unknown;
        const slow = overtaken(phone, async () => {
          await gifted(await sendGift(phone, second.id, itemId));
          before = await kept();
        });

        // The gift of the day is spent too, and the first one may have healed or filled it.
        await expectStateChanged(await sendGift(slow.phone, pet.id, itemId), 'no_item');

        expect(slow.guardedBatches(), 'the second attempt sees that there is none').toBe(1);
        expect(before).toBeDefined();
        expect(await kept()).toEqual(before);
        expect(await held(world.kid.id)).toEqual({ [itemId]: 0 });
        expect(await usesOf(world.kid.id)).toEqual({ gift: 1 });
      }
    },
  );

  it('E06-REQ-69, E06-REQ-87 (R96): at the same instant', async () => {
    const { world, pet, phone } = await neighbours({ baya: 1 });
    const second = await seedSick(world.tutor.id);

    const answers = await Promise.all([pet, second].map(({ id }) => sendGift(phone, id, 'baya')));

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(outcomes.sort()).toEqual(['no_item', 'ok']);
    expect(await held(world.kid.id)).toEqual({ baya: 0 });
    expect(await giftFacts()).toHaveLength(1);
  });

  it('E06-REQ-69 (R97): spent on one of their own before the batch: `no_item`, and the gift of the day is kept', async () => {
    const { world, pet, phone } = await neighbours({ baya: 1 });
    const own = await seedBaby(world.kid.id, stats(1500, 5000, 5000, 5000));
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await cared(await takeCareWith(phone, own.id, 'feed', 'baya'));
      before = await kept();
    });

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'baya'), 'no_item');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ command: 1 });
    expect(await petRow(pet.id)).toEqual(pet);
  });

  it('E06-REQ-69 (R97): and the other way round: the care gets `no_item`, and spends no command', async () => {
    const { world, pet, phone } = await neighbours({ baya: 1 });
    const own = await seedBaby(world.kid.id, stats(1500, 5000, 5000, 5000));
    const slow = overtaken(phone, async () => gifted(await sendGift(phone, pet.id, 'baya')));

    await expectStateChanged(await takeCareWith(slow.phone, own.id, 'feed', 'baya'), 'no_item');

    expect(await usesOf(world.kid.id)).toEqual({ gift: 1 });
    expect(await petRow(own.id)).toEqual(own);
    expect(await held(world.kid.id)).toEqual({ baya: 0 });
  });

  it('E06-REQ-69 (R97): at the same instant: one of the two', async () => {
    const { world, pet, phone } = await neighbours({ baya: 1 });
    const own = await seedBaby(world.kid.id, stats(1500, 5000, 5000, 5000));

    const answers = await Promise.all([
      sendGift(phone, pet.id, 'baya'),
      takeCareWith(phone, own.id, 'feed', 'baya'),
    ]);

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect([...outcomes].sort()).toEqual(['no_item', 'ok']);
    expect(await usesOf(world.kid.id)).toEqual(outcomes[0] === 'ok' ? { gift: 1 } : { command: 1 });
    expect(await held(world.kid.id)).toEqual({ baya: 0 });
  });
});

describe('several of one Member at once', () => {
  it('E06-REQ-70, E06-REQ-87 (R98): ten gifts with units for all: exactly one', async () => {
    const { world, phone } = await neighbours({ baya: 10 });
    const pets = await tenPets(world);

    const answers = await Promise.all(pets.map(({ id }) => sendGift(phone, id, 'baya')));

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(count(outcomes, 'ok')).toBe(1);
    expect(count(outcomes, 'daily_limit_reached')).toBe(9);
    expect(await usesOf(world.kid.id)).toEqual({ gift: 1 });
    expect(await held(world.kid.id)).toEqual({ baya: 9 });
    expect((await rows('carogotchis')).filter(({ version }) => version === 2)).toHaveLength(1);
    expect(await giftFacts()).toHaveLength(1);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E06-REQ-70 (R98): ten toys to one owner: one more, and not ten', async () => {
    const { world, pet, phone } = await neighbours({ cometa: 10 });

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => sendGift(phone, pet.id, 'cometa')),
    );

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(count(outcomes, 'ok')).toBe(1);
    expect(count(outcomes, 'daily_limit_reached')).toBe(9);
    expect(await held(world.kid.id)).toEqual({ cometa: 9 });
    expect(await held(world.other.id)).toEqual({ cometa: 1 });
  });

  it.each([FOOD, MEDICINE, TOY])(
    'E06-REQ-70 (R83, R98): $name: the gift of the day, made to another one before the batch',
    async ({ send }) => {
      const { world, pet, phone } = await neighbours({ ...ITEMS, sopa: 1 });
      const second = await seedSick(world.tutor.id);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await gifted(await sendGift(phone, second.id, 'sopa'));
        before = await kept();
      });

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('409 daily_limit_reached');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
      expect(await held(world.kid.id)).toEqual({ ...ITEMS, sopa: 0 });
    },
  );

  it.each(['to ten Carogotchis', 'to the same one'])(
    'E06-REQ-76, E06-REQ-87 (R104): ten Emotes %s: exactly five',
    async (where) => {
      const { world, pet, phone } = await neighbours();
      const pets = where === 'to the same one' ? Array(10).fill(pet) : await tenPets(world);

      const answers = await Promise.all(pets.map(({ id }) => sendEmote(phone, id)));

      const outcomes = await Promise.all(answers.map(outcomeOf));
      expect(count(outcomes, 'ok')).toBe(5);
      expect(count(outcomes, 'daily_limit_reached')).toBe(5);
      expect(await usesOf(world.kid.id)).toEqual({ emote: 5 });
      expect(await emoteFacts()).toHaveLength(5);
      expect(await rows('command_receipts')).toHaveLength(5);
    },
  );

  it('E06-REQ-76 (R83): the last Emote, sent to another one before the batch', async () => {
    const { world, pet, phone } = await neighbours();
    const second = await seedSick(world.tutor.id);
    await seedUsage(world.kid.id, LIMITS.emote - 1, NOW, 'emote');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await emoted(await sendEmote(phone, second.id));
      before = await kept();
    });

    expect(await answerOf(await sendEmote(slow.phone, pet.id))).toBe('409 daily_limit_reached');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-76: the first two of a day, without a row yet: both count', async () => {
    const { world, pet, phone } = await neighbours();
    const slow = overtaken(phone, async () => emoted(await sendEmote(phone, pet.id)));

    const { interactions } = await emoted(await sendEmote(slow.phone, pet.id));

    expect(await usesOf(world.kid.id)).toEqual({ emote: 2 });
    // What it read, plus 1: it can fall short, and the next read puts it right (R71).
    expect([1, 2]).toContain(interactions.emote.used);
    expect((await pageOf(phone, pet.id)).interactions?.emote.used).toBe(2);
  });

  it('E06-REQ-70, E06-REQ-76 (R82): a gift, a help and an Emote at once: the three are done', async () => {
    const { world, pet, phone } = await neighbours({ pelota: 1 });

    const answers = await Promise.all([
      sendGift(phone, pet.id, 'pelota'),
      sendHelp(phone, pet.id, 'clean'),
      sendEmote(phone, pet.id),
    ]);

    expect(await Promise.all(answers.map(outcomeOf))).toEqual(['ok', 'ok', 'ok']);
    expect(await usesOf(world.kid.id)).toEqual({ gift: 1, help: 1, emote: 1 });
  });
});

describe('two people and the same one', () => {
  it('E06-REQ-64, E06-REQ-71 (R100): two medicines: one heals, and the other keeps its item and its gift', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ tirita: 1 });
    await seedStack(world.tutor.id, 'jarabe', 1);
    const tutor = await phoneOf('tutor');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await gifted(await sendGift(tutor, pet.id, 'jarabe'));
      before = await kept();
    });

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'tirita'), 'not_sick');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await held(world.kid.id)).toEqual({ tirita: 1 });
    expect(await usesOf(world.kid.id)).toEqual({});
    expect(await recoveries()).toMatchObject([
      { actor_member_id: world.tutor.id, payload: { by: 'gift' } },
    ]);
  });

  it('E06-REQ-64 (R100): at the same instant: one recovery', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ tirita: 1 });
    for (const who of ['tutor', 'otherTutor'] as const) await seedStack(world[who].id, 'tirita', 1);
    const phones = [phone, await phoneOf('tutor'), await phoneOf('otherTutor')];

    const answers = await Promise.all(phones.map((one) => sendGift(one, pet.id, 'tirita')));

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(outcomes.sort()).toEqual(['not_sick', 'not_sick', 'ok']);
    expect(await recoveries()).toHaveLength(1);
    const left = (await rows('item_stacks')).map(({ quantity }) => Number(quantity));
    expect(left.sort()).toEqual([0, 1, 1]);
  });

  it('E06-REQ-64 (R101): the third help wins: not_sick, and the medicine is kept', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ tirita: 1 }, { sick_help_count: 2 });
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => helped(await sendHelp(tutor, pet.id, 'feed')));

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'tirita'), 'not_sick');

    expect(await held(world.kid.id)).toEqual({ tirita: 1 });
    expect(await usesOf(world.kid.id)).toEqual({});
    expect(await recoveries()).toMatchObject([
      { actor_member_id: world.tutor.id, payload: { by: 'help' } },
    ]);
  });

  it.each([
    // From 4320 the help reaches the cap (R127).
    ['tirita', 'ok', 5760],
    // It leaves the meter full.
    ['infusion', 'not_needed', 7200],
  ])(
    'E06-REQ-64 (R101): a `%s` wins: the third help is a normal one: %s',
    async (itemId, outcome, food) => {
      const { world, pet, phone, phoneOf } = await neighbours(
        { [itemId]: 1 },
        { sick_help_count: 2 },
      );
      const tutor = await phoneOf('tutor');
      const slow = overtaken(tutor, async () => gifted(await sendGift(phone, pet.id, itemId)));

      const sent = await sendHelp(slow.phone, pet.id, 'feed');

      expect(await outcomeOf(sent)).toBe(outcome);
      if (outcome === 'ok') expect((await helped(sent)).transitions).toEqual([]);
      expect(await petRow(pet.id)).toMatchObject({
        food,
        wellbeing: 'well',
        sick_help_count: 0,
      });
      expect(await recoveries()).toMatchObject([
        { actor_member_id: world.kid.id, payload: { by: 'gift' } },
      ]);
    },
  );

  it('E06-REQ-64: its owner heals it first: not_sick', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ tirita: 1 });
    const own = await phoneOf('other');
    const slow = overtaken(phone, async () => success(await takeCare(own, pet.id, 'heal')));

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'tirita'), 'not_sick');

    expect(await held(world.kid.id)).toEqual({ tirita: 1 });
    expect(await recoveries()).toMatchObject([{ payload: { by: 'owner' } }]);
  });

  it.each(['its owner', 'another'])(
    'E06-REQ-63, E06-REQ-71 (R102): %s feeds it first: the food goes on top',
    async (who) => {
      const { world, pet, phone, phoneOf } = await neighbours({ galleta: 1 });
      const slow = overtaken(phone, async () =>
        who === 'another'
          ? helped(await sendHelp(await phoneOf('tutor'), pet.id, 'feed'))
          : success(await takeCare(await phoneOf('other'), pet.id, 'feed')),
      );

      const answer = await gifted(await sendGift(slow.phone, pet.id, 'galleta'));

      expect(answer.carogotchi).toMatchObject({
        stats: { food: 5760, happiness: 1440 },
        version: 3,
      });
      expect(await petRow(pet.id)).toMatchObject({ food: 5760, version: 3 });
      expect(await held(world.kid.id)).toEqual({ galleta: 0 });
    },
  );

  it('E06-REQ-66, E06-REQ-71 (R102): and if that fills it, not_needed, and the item is kept', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ baya: 1 }, { food: 3000 });
    const own = await phoneOf('other');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await success(await takeCare(own, pet.id, 'feed'));
      before = await kept();
    });

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'baya'), 'not_needed');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await held(world.kid.id)).toEqual({ baya: 1 });
  });

  it('E06-REQ-66: its owner puts it to sleep first: asleep, for food', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ baya: 1 });
    const own = await phoneOf('other');
    const slow = overtaken(phone, async () => success(await takeCare(own, pet.id, 'sleep')));

    await expectStateChanged(await sendGift(slow.phone, pet.id, 'baya'), 'asleep');

    expect(await usesOf(world.kid.id)).toEqual({});
  });

  it('E06-REQ-71: a care of its owner, overtaken by a gift, is done over it', async () => {
    const { pet, phone, phoneOf } = await neighbours({ tirita: 1 });
    const slow = overtaken(await phoneOf('other'), async () =>
      gifted(await sendGift(phone, pet.id, 'tirita')),
    );

    await expectStateChanged(await takeCare(slow.phone, pet.id, 'heal'), 'not_sick');

    expect(await recoveries()).toMatchObject([{ payload: { by: 'gift' } }]);
  });
});

describe('a toy, while its owner spends or wins the same one (R103)', () => {
  /** Its owner can play with it. */
  const PLAYFUL = stats(3000, 3000, 2000, 7000);

  it.each(['before the batch of the gift', 'before that of its owner'])(
    'E06-REQ-65, E06-REQ-69, E06-REQ-87 (R86): spent %s: both are applied',
    async (when) => {
      const { world, phoneOf } = await setUp();
      const pet = await seedBaby(world.other.id, PLAYFUL);
      await seedStack(world.kid.id, 'pelota', 1);
      await seedStack(world.other.id, 'pelota', 1);
      const [phone, own] = [await phoneOf('kid'), await phoneOf('other')];
      const plays = async (one: Browser) =>
        cared(await takeCareWith(one, pet.id, 'play', 'pelota'));
      const gives = async (one: Browser) => gifted(await sendGift(one, pet.id, 'pelota'));

      if (when === 'before the batch of the gift') {
        await gives(overtaken(phone, () => plays(own)).phone);
      } else {
        await plays(overtaken(own, () => gives(phone)).phone);
      }

      expect(await held(world.other.id)).toEqual({ pelota: 1 });
      expect(await held(world.kid.id)).toEqual({ pelota: 0 });
      expect(await petRow(pet.id)).toMatchObject({ happiness: 2000 + 4320, version: 2 });
    },
  );

  it('E06-REQ-65 (R86): at the same instant', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, PLAYFUL);
    await seedStack(world.kid.id, 'pelota', 1);
    await seedStack(world.other.id, 'pelota', 3);

    const answers = await Promise.all([
      sendGift(await phoneOf('kid'), pet.id, 'pelota'),
      takeCareWith(await phoneOf('other'), pet.id, 'play', 'pelota'),
    ]);

    expect(await Promise.all(answers.map(outcomeOf))).toEqual(['ok', 'ok']);
    expect(await held(world.other.id)).toEqual({ pelota: 3 });
  });

  it('E06-REQ-65 (R86): what its owner wins meanwhile is kept, whichever it is', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, PLAYFUL);
    await forgetItemGrants(world.other.id);
    for (const itemId of TOYS) {
      await seedStack(world.other.id, itemId, 1);
    }
    await seedStack(world.kid.id, 'pelota', 1);
    const own = await phoneOf('other');
    const won: string[] = [];
    const slow = overtaken(await phoneOf('kid'), async () => {
      const { granted } = await cared(await takeCare(own, pet.id, 'play'));
      for (const one of granted ?? []) if (one.kind === 'item') won.push(one.itemId);
    });

    await gifted(await sendGift(slow.phone, pet.id, 'pelota'));

    expect(won.length).toBeGreaterThan(0);
    const expected: Record<string, number> = Object.fromEntries(TOYS.map((id) => [id, 1]));
    for (const itemId of [...won, 'pelota']) expected[itemId] = (expected[itemId] ?? 0) + 1;
    expect(await held(world.other.id)).toEqual(expected);
  });

  it('E06-REQ-65: two people give the same toy to an owner without a stack of it: two', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ peonza: 1 });
    await seedStack(world.tutor.id, 'peonza', 1);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => gifted(await sendGift(tutor, pet.id, 'peonza')));

    await gifted(await sendGift(slow.phone, pet.id, 'peonza'));

    expect(await held(world.other.id)).toEqual({ peonza: 2 });
  });

  it('E06-REQ-69: two that give to each other the same toy at once: each keeps one', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ peonza: 1 });
    await seedStack(world.other.id, 'peonza', 1);
    const ofKid = await seedBaby(world.kid.id);

    const answers = await Promise.all([
      sendGift(phone, pet.id, 'peonza'),
      sendGift(await phoneOf('other'), ofKid.id, 'peonza'),
    ]);

    expect(await Promise.all(answers.map(outcomeOf))).toEqual(['ok', 'ok']);
    expect(await held(world.kid.id)).toEqual({ peonza: 1 });
    expect(await held(world.other.id)).toEqual({ peonza: 1 });
  });
});

describe('with a retirement', () => {
  it.each(ALL)(
    'E06-REQ-71, E06-REQ-76 (R105): $name, of the owner, before the batch: not_found and nothing saved',
    async ({ send }) => {
      const { world, pet, phone, retire } = await neighbours(ITEMS);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await retire(world.other.id);
        before = await kept();
      });

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
    },
  );

  it.each(ALL)(
    'E06-REQ-71, E06-REQ-76 (R105, D-E02-27): $name, also one that wins in its last attempt, and leaves the Carogotchi alone',
    async ({ send }) => {
      const { world, pet, phone, phoneOf } = await neighbours(ITEMS);
      const spare = await seedReadyEgg(world.other.id, { warmth: 0 });
      const own = await phoneOf('other');
      let before: unknown;
      const slow = overtaken(phone, async () => {
        let cares = 0;
        const retiring = overtaken(
          await phoneOf('admin'),
          async () => {
            if (cares === 2) return;
            cares += 1;
            await success(await takeCare(own, spare.id, 'warm'));
          },
          false,
        );
        await success(await retireMember(retiring.phone, world.other.id));
        expect(retiring.guardedBatches()).toBe(3);
        before = await kept();
      });

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
      expect(await petRow(pet.id)).toEqual(pet);
    },
  );

  it.each(ALL)(
    'E06-REQ-71, E06-REQ-76 (R106): $name, of who acts, before the batch: unauthenticated and nothing saved',
    async ({ send }) => {
      const { world, pet, phone, retire } = await neighbours(ITEMS);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await retire(world.kid.id);
        before = await kept();
      });

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('401 unauthenticated');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
    },
  );

  it.each(ALL)(
    'E06-REQ-71, E06-REQ-76 (R105): $name, of the owner, at once: one of the two orders',
    async ({ send, type, spent }) => {
      const { world, pet, phone, phoneOf } = await neighbours(ITEMS);
      const admin = await phoneOf('admin');

      const [sent, retiring] = await Promise.all([
        send(phone, pet.id),
        retireMember(admin, world.other.id),
      ]);

      expect(retiring.status).toBe(200);
      expect([200, 404]).toContain(sent.status);
      const done = sent.status === 200;
      expect(await factsOfBoth()).toHaveLength(done ? 1 : 0);
      expect(await usesOf(world.kid.id)).toEqual(done ? { [type]: 1 } : {});
      expect(await held(world.kid.id)).toEqual(done ? spent : ITEMS);
    },
  );
});

describe('with a change of the Carogotchi', () => {
  /** Its owner has another adult at home, so that this one can go to rest. */
  async function twoAdults() {
    const { world, phoneOf } = await setUp();
    for (const [id, quantity] of Object.entries(ITEMS)) await seedStack(world.kid.id, id, quantity);
    await seedAdult(world.other.id);
    const pet = await seedAdult(world.other.id, { food: 0, wellbeing: 'sick' });
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    return { world, pet, phone, rests: async () => success(await sendToRest(own, pet.id)) };
  }

  it.each([FOOD, MEDICINE])(
    'E06-REQ-71, E06-REQ-77 (R107): $name: it goes to rest before the batch: not_found and nothing saved',
    async ({ send }) => {
      const { pet, phone, rests } = await twoAdults();
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await rests();
        before = await kept();
      });

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
    },
  );

  it.each([TOY, EMOTE])(
    'E06-REQ-71, E06-REQ-73 (R107, race 16): $name: it goes to rest before the batch, and is accepted',
    async ({ send, type, spent }) => {
      const { world, pet, phone, rests } = await twoAdults();
      let resting: unknown;
      const slow = overtaken(phone, async () => {
        await rests();
        resting = await petRow(pet.id);
      });

      await success(await send(slow.phone, pet.id));

      expect(resting).toMatchObject({ resting: 1 });
      expect(await petRow(pet.id)).toEqual(resting);
      expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
      expect(await held(world.kid.id)).toEqual(spent);
      expect(await held(world.other.id)).toEqual(type === 'gift' ? { pelota: 1 } : {});
      // Control: the next one does not find it.
      expect(await answerOf(await sendEmote(phone, pet.id))).toBe('404 not_found');
    },
  );

  it.each(ALL)(
    'E06-REQ-77 (R73): $name: it goes to rest after the permission: not_found and nothing saved',
    async ({ send }) => {
      const { pet, phone, rests } = await twoAdults();
      let before: unknown;
      const slow = overtaken(
        phone,
        async () => undefined,
        true,
        async () => {
          await rests();
          before = await kept();
        },
      );

      expect(await answerOf(await send(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
    },
  );

  it('E06-REQ-73 (R108): it hatches before the batch: an Emote is accepted, and the baby is as it was born', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.other.id);
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    let born: unknown;
    const slow = overtaken(phone, async () => {
      await success(await hatch(own, egg.id, 'Musgo'));
      born = await petRow(egg.id);
    });

    await emoted(await sendEmote(slow.phone, egg.id));

    expect(slow.guardedBatches()).toBe(1);
    expect(born).toMatchObject({ stage: 'baby', name: 'Musgo' });
    expect(await petRow(egg.id)).toEqual(born);
    expect(await usesOf(world.kid.id)).toEqual({ emote: 1 });
  });

  it('E06-REQ-66 (R108): a gift judged on the egg is `egg`; after the permission, it is judged on the baby', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.other.id, { food: 1000 });
    for (const [id, quantity] of Object.entries(ITEMS)) await seedStack(world.kid.id, id, quantity);
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    const judged = overtaken(phone, async () => undefined);
    for (const itemId of Object.keys(ITEMS)) {
      await expectStateChanged(await sendGift(judged.phone, egg.id, itemId), 'egg');
    }
    expect(judged.guardedBatches(), 'there is no batch to start again').toBe(0);
    const hooked = hookedStore({
      read: async () => {
        await success(await hatch(own, egg.id, 'Musgo'));
        // Hungry, whatever the figures of a birth are.
        await update('carogotchis', egg.id, { food: 1441 });
      },
    });
    const { clock, seed } = phone.app;
    const slow = sameBrowser(phone, { store: hooked.store, clock, seed });

    const answer = await gifted(await sendGift(slow, egg.id, 'baya'));

    expect(answer.carogotchi).toMatchObject({
      stage: 'baby',
      name: 'Musgo',
      // 1441 and the 4320 of a `baya`, up to the cap (R127).
      stats: { food: 5760 },
      version: 3,
    });
  });
});

it.each(ALL)(
  'E06-REQ-70, E06-REQ-76 (R82): $name: the Clan day changes meanwhile: it is of the day of the request',
  async ({ send, type }) => {
    const { world, pet, phone, clock } = await neighbours(ITEMS);
    // One millisecond before midnight in Madrid.
    clock.advance(11 * 60 * MINUTE - 1);
    const slow = overtaken(phone, async () => clock.advance(1));

    const { body } = await success(await send(slow.phone, pet.id));

    expect(body.serverNow).toBe(NOW + 11 * 60 * MINUTE - 1);
    expect(await usesOf(world.kid.id)).toEqual({ [type]: 1 });
    expect(await factsOfBoth()).toMatchObject([{ clan_day: '2026-01-15' }]);
  },
);
