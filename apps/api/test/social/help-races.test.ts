/**
 * «Twice, and at once» of CONTRACTS-6.2.md (R27 to R39). `overtaken` places another command between the
 * read of a help and its batch; `Promise.all` sends several at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clockOf,
  DAY,
  kept,
  MINUTE,
  NOW,
  overtaken,
  recorded,
  setUp,
  stats,
} from '../collection/setup';
import { answerOf, sameBrowser } from '../support/admin';
import { expectStateChanged, success } from '../support/adoption';
import {
  hatch,
  newCommandId,
  renamePet,
  seedAdult,
  seedReadyEgg,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { rowById, rows, update } from '../support/inspect';
import { retireMember } from '../support/retirement';
import {
  factsOfType,
  helped,
  helpFacts,
  KINDS,
  LIMITS,
  outcomeOf,
  pageOf,
  seedNeedy,
  seedSick,
  sendHelp,
  told,
  usesOf,
} from '../support/social';
import { hookedStore } from '../support/store-hooks';

beforeEach(resetDatabase);

async function neighbours(seed: Parameters<typeof seedSick>[1] = {}) {
  const context = await setUp();
  const pet = await seedSick(context.world.other.id, seed);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

const petRow = (id: string) => rowById('carogotchis', id);
const recoveries = () => factsOfType('carogotchi.recovered');

/** Ten of the Clan, of the four that are not the kid, each of which takes a help. */
async function tenPets(world: Awaited<ReturnType<typeof neighbours>>['world']) {
  const owners = [world.other, world.otherTutor, world.tutor, world.admin];
  const pets = [];
  for (let at = 0; at < 10; at += 1) {
    pets.push(await seedNeedy((owners[at % owners.length] as { id: string }).id));
  }
  return pets;
}

const count = (outcomes: string[], one: string) => outcomes.filter((each) => each === one).length;

describe('the same help twice (R27, R33)', () => {
  it('E06-REQ-47: one after another: the saved answer, with its hour and its uses of then', async () => {
    const { world, pet, phone } = await neighbours();
    const commandId = newCommandId();
    const first = await success(await sendHelp(phone, pet.id, 'feed', { commandId }));
    await helped(await sendHelp(phone, pet.id, 'clean'));
    await helped(await sendHelp(phone, pet.id, 'cheer'));
    const before = await kept();

    // With the limit spent, the Carogotchi healed and another day too.
    for (const ahead of [0, 5 * MINUTE, DAY]) {
      const again = await sendHelp(clockOf(phone, ahead), pet.id, 'feed', { commandId });
      expect((await success(again)).body).toStrictEqual(first.body);
    }

    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ help: 3 });
  });

  it('E06-REQ-47: overtaken by its twin: the same answer, one use and one effect', async () => {
    // One help more fills the meter: whoever asks again must not be told so.
    for (const seed of [{}, { wellbeing: 'sad', sad_since: NOW, food: 5000 }] as const) {
      await resetDatabase();
      const { world, pet, phone } = await neighbours(seed);
      const commandId = newCommandId();
      let first: unknown;
      let before: unknown;
      const slow = overtaken(phone, async () => {
        first = (await success(await sendHelp(phone, pet.id, 'feed', { commandId }))).body;
        before = await kept();
      });

      const second = await success(await sendHelp(slow.phone, pet.id, 'feed', { commandId }));

      expect(first).toBeDefined();
      expect(second.body).toStrictEqual(first);
      expect(await kept()).toEqual(before);
      expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
    }
  });

  it('E06-REQ-47: ten at once: one use, one fact and one receipt', async () => {
    const { world, pet, phone } = await neighbours();
    const commandId = newCommandId();

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => sendHelp(phone, pet.id, 'feed', { commandId })),
    );

    const bodies = [];
    for (const response of answers) bodies.push((await success(response)).body);
    for (const body of bodies) expect(body).toStrictEqual(bodies[0]);
    expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
    expect(await helpFacts()).toHaveLength(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await petRow(pet.id)).toMatchObject({ food: 2880, sick_help_count: 1, version: 2 });
  });

  it('E06-REQ-47 (R27): the same `commandId` for something else is validation_failed', async () => {
    const { world, pet, phone } = await neighbours();
    const second = await seedSick(world.other.id);
    const commandId = newCommandId();
    await helped(await sendHelp(phone, pet.id, 'feed', { commandId }));
    const before = await kept();

    for (const sent of [
      await sendHelp(phone, pet.id, 'clean', { commandId }),
      await sendHelp(phone, pet.id, 'feed', { commandId, memberId: world.tutor.id }),
      await sendHelp(phone, second.id, 'feed', { commandId }),
    ]) {
      expect(await told(sent)).toEqual({
        status: 422,
        code: 'validation_failed',
        details: { fields: ['commandId'] },
      });
    }

    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-47: of another Member, the same `commandId` is another help', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const commandId = newCommandId();

    await helped(await sendHelp(phone, pet.id, 'feed', { commandId }));
    await helped(await sendHelp(await phoneOf('tutor'), pet.id, 'feed', { commandId }));

    expect(await petRow(pet.id)).toMatchObject({ food: 5760, sick_help_count: 2 });
    expect(await usesOf(world.tutor.id)).toEqual({ help: 1 });
  });
});

describe('a retry when it is not to be seen any more (R28, D-E06-14)', () => {
  it.each(['rests', 'is of a retired Member'])(
    'E06-REQ-47: it %s: not_found, although it was done',
    async (how) => {
      const { world, phoneOf, retire } = await setUp();
      await seedAdult(world.other.id);
      const pet = await seedAdult(world.other.id, { ...stats(0, 0, 0, 0), wellbeing: 'sick' });
      const phone = await phoneOf('kid');
      const commandId = newCommandId();
      await helped(await sendHelp(phone, pet.id, 'feed', { commandId }));
      if (how === 'rests') await success(await sendToRest(await phoneOf('other'), pet.id));
      else await retire(world.other.id);
      const before = await kept();

      const again = await sendHelp(phone, pet.id, 'feed', { commandId });

      expect(await answerOf(again)).toBe('404 not_found');
      expect(await kept()).toEqual(before);
      expect(await petRow(pet.id)).toMatchObject({ food: 2880, sick_help_count: 1 });
      expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
    },
  );
});

describe('three attempts (R29)', () => {
  it('E06-REQ-48: then `conflict`, with nothing saved, and the same `commandId` works', async () => {
    const { world, pet, phone } = await neighbours();
    let version = 1;
    const slow = overtaken(
      phone,
      async () => {
        version += 1;
        await update('carogotchis', pet.id, { version });
      },
      false,
    );
    const commandId = newCommandId();
    const { carogotchis: _, ...before } = await kept();

    expect(await answerOf(await sendHelp(slow.phone, pet.id, 'feed', { commandId }))).toBe(
      '409 conflict',
    );

    expect(slow.guardedBatches()).toBe(3);
    expect(await kept()).toMatchObject(before);
    expect(await petRow(pet.id)).toEqual({ ...pet, version: 4 });

    await helped(await sendHelp(phone, pet.id, 'feed', { commandId }));
    expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
  });

  it('E06-REQ-48: overtaken twice, the third one is saved', async () => {
    const { pet, phone, phoneOf } = await neighbours();
    const [tutor, own] = [await phoneOf('tutor'), await phoneOf('other')];
    const turns = [() => sendHelp(tutor, pet.id, 'clean'), () => takeCare(own, pet.id, 'feed')];
    const slow = overtaken(
      phone,
      async () => {
        const next = turns.shift();
        if (next) await success(await next());
      },
      false,
    );

    const answer = await helped(await sendHelp(slow.phone, pet.id, 'feed'));

    expect(slow.guardedBatches()).toBe(3);
    expect(answer.carogotchi).toMatchObject({ stats: stats(5760, 4320, 0, 0), version: 4 });
    expect(await petRow(pet.id)).toMatchObject({ sick_help_count: 2, version: 4 });
  });
});

describe('two people and the same one (R30)', () => {
  it('E06-REQ-48: two helps to one that is sick: both count', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => helped(await sendHelp(tutor, pet.id, 'feed')));

    const answer = await helped(await sendHelp(slow.phone, pet.id, 'feed'));

    expect(answer.carogotchi).toMatchObject({ stats: { food: 5760 }, version: 3 });
    expect(await petRow(pet.id)).toMatchObject({ food: 5760, sick_help_count: 2, version: 3 });
    expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
    expect(await usesOf(world.tutor.id)).toEqual({ help: 1 });
  });

  it('E06-REQ-48: the first one fills its meter: the second is not_needed, and spends nothing', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({
      wellbeing: 'sad',
      sad_since: NOW,
      food: 5000,
    });
    const tutor = await phoneOf('tutor');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await helped(await sendHelp(tutor, pet.id, 'feed'));
      before = await kept();
    });

    await expectStateChanged(await sendHelp(slow.phone, pet.id, 'feed'), 'not_needed');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({});
  });

  it.each([
    ['feed', stats(5760, 0, 0, 0), 'sick', 1],
    ['heal', stats(5760, 2880, 2880, 2880), 'well', 0],
  ] as const)(
    'E06-REQ-48: its owner does «%s» meanwhile: the help goes on top of it',
    async (action, left, wellbeing, sick_help_count) => {
      const { pet, phone, phoneOf } = await neighbours();
      const own = await phoneOf('other');
      const slow = overtaken(phone, async () => success(await takeCare(own, pet.id, action)));

      const answer = await helped(await sendHelp(slow.phone, pet.id, 'feed'));

      expect(answer.carogotchi).toMatchObject({ stats: left, wellbeing });
      // Its owner is who has healed it, if it is healed: that is not of this help.
      expect(answer.transitions).toEqual([]);
      expect(await petRow(pet.id)).toMatchObject({ ...left, wellbeing, sick_help_count });
    },
  );

  it('E06-REQ-48: its owner puts it to sleep meanwhile: asleep', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const own = await phoneOf('other');
    const slow = overtaken(phone, async () => success(await takeCare(own, pet.id, 'sleep')));

    await expectStateChanged(await sendHelp(slow.phone, pet.id, 'feed'), 'asleep');

    expect(await usesOf(world.kid.id)).toEqual({});
    expect(await helpFacts()).toEqual([]);
  });

  it('E06-REQ-48: a care of its owner, overtaken by a help, is done over it', async () => {
    const { pet, phone, phoneOf } = await neighbours({ sick_help_count: 2 });
    const slow = overtaken(await phoneOf('other'), async () =>
      helped(await sendHelp(phone, pet.id, 'feed')),
    );

    // The help has just healed it.
    await expectStateChanged(await takeCare(slow.phone, pet.id, 'heal'), 'not_sick');

    expect(await recoveries()).toMatchObject([{ payload: { by: 'help' } }]);
    expect(await petRow(pet.id)).toMatchObject({ food: 2880, wellbeing: 'well', version: 2 });
  });

  it('E06-REQ-48: an administrator renames it meanwhile: both are kept', async () => {
    const { pet, phone, phoneOf } = await neighbours();
    const admin = await phoneOf('admin');
    const slow = overtaken(phone, async () => success(await renamePet(admin, pet.id, 'Musgo')));

    const answer = await helped(await sendHelp(slow.phone, pet.id));

    expect(answer.carogotchi).toMatchObject({ name: 'Musgo', stats: { food: 2880 }, version: 3 });
    expect(await petRow(pet.id)).toMatchObject({ name: 'Musgo', food: 2880, version: 3 });
  });

  it('E06-REQ-48 (D-E06-17): it changes after the permission: another attempt, over what it is now', async () => {
    const { pet, phone } = await neighbours();
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => update('carogotchis', pet.id, { hygiene: 4000, version: 2 }),
    );

    const answer = await helped(await sendHelp(slow.phone, pet.id));

    expect(slow.guardedBatches(), 'the first attempt sends no batch').toBe(1);
    expect(answer.carogotchi).toMatchObject({ stats: { food: 2880, hygiene: 4000 }, version: 3 });
  });
});

describe('the third help from two people (R34)', () => {
  it('E06-REQ-48, E06-REQ-59: the first heals, and the other is a normal one: example E', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ sick_help_count: 2 });
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => helped(await sendHelp(tutor, pet.id, 'feed')));

    const answer = await helped(await sendHelp(slow.phone, pet.id, 'feed'));

    expect(answer.transitions).toEqual([]);
    expect(answer.carogotchi.stats).toEqual(stats(5760, 2880, 2880, 2880));
    expect(await petRow(pet.id)).toMatchObject({ wellbeing: 'well', sick_help_count: 0 });
    expect(await recoveries()).toMatchObject([{ actor_member_id: world.tutor.id }]);
    expect(await helpFacts()).toHaveLength(2);
  });

  it('E06-REQ-59: with its meter full by then: not_needed', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ sick_help_count: 2, food: 5000 });
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => helped(await sendHelp(tutor, pet.id, 'feed')));

    await expectStateChanged(await sendHelp(slow.phone, pet.id, 'feed'), 'not_needed');

    expect(await usesOf(world.kid.id)).toEqual({});
    expect(await recoveries()).toMatchObject([{ actor_member_id: world.tutor.id }]);
  });

  it('E06-REQ-59: at the same instant: one recovery, whoever it is', async () => {
    const { pet, phone, phoneOf } = await neighbours({ sick_help_count: 2 });
    const phones = [phone, await phoneOf('tutor'), await phoneOf('otherTutor')];

    const answers = await Promise.all(phones.map((one) => sendHelp(one, pet.id, 'clean')));

    const healing = [];
    for (const response of answers) {
      const outcome = await outcomeOf(response);
      expect(['ok', 'not_needed', 'conflict']).toContain(outcome);
      if (outcome === 'ok') healing.push(...(await helped(response)).transitions);
    }
    expect(healing).toEqual([{ type: 'carogotchi.recovered', occurredAt: NOW, by: 'help' }]);
    expect(await recoveries()).toHaveLength(1);
    expect(await petRow(pet.id)).toMatchObject({ wellbeing: 'well', sick_help_count: 0 });
  });
});

describe('ten helps of one Member at once', () => {
  it('E06-REQ-59 (R31): to ten Carogotchis: exactly three are accepted', async () => {
    const { world, phone } = await neighbours();
    const pets = await tenPets(world);

    const answers = await Promise.all(pets.map(({ id }) => sendHelp(phone, id)));

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(count(outcomes, 'ok')).toBe(3);
    expect(count(outcomes, 'daily_limit_reached')).toBe(7);
    expect(await usesOf(world.kid.id)).toEqual({ help: 3 });
    const changed = (await rows('carogotchis')).filter(({ version }) => version === 2);
    expect(changed).toHaveLength(3);
    expect(await helpFacts()).toHaveLength(3);
    expect(await rows('command_receipts')).toHaveLength(3);
  });

  it('E06-REQ-59 (R32): to one that is sick: three, and no `conflict` hides a fourth', async () => {
    const { world, pet, phone } = await neighbours();
    const commands = Array.from({ length: 10 }, newCommandId);

    const answers = await Promise.all(
      commands.map((commandId) => sendHelp(phone, pet.id, 'feed', { commandId })),
    );

    const outcomes = await Promise.all(answers.map(outcomeOf));
    expect(count(outcomes, 'ok')).toBe(3);
    // One that is judged once the third has healed it finds its meter full, and the reason of the rules
    // goes before the limit (R16).
    const refusals = outcomes.filter((outcome) => outcome !== 'ok');
    expect(refusals).toHaveLength(7);
    for (const outcome of refusals) {
      expect(['daily_limit_reached', 'conflict', 'not_needed']).toContain(outcome);
    }
    const before = await kept();
    for (const [at, commandId] of commands.entries()) {
      if (outcomes[at] !== 'conflict') continue;
      const again = await outcomeOf(await sendHelp(phone, pet.id, 'feed', { commandId }));
      expect(['daily_limit_reached', 'not_needed']).toContain(again);
    }
    expect(await kept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ help: 3 });
    expect(await recoveries()).toHaveLength(1);
    expect(await petRow(pet.id)).toMatchObject({ wellbeing: 'well', version: 4 });
  });

  it('E06-REQ-40, E06-REQ-41 (R20): the last use, spent on another one before the batch', async () => {
    const { world, pet, phone } = await neighbours();
    const second = await seedSick(world.other.id);
    await seedUsage(world.kid.id, LIMITS.help - 1, NOW, 'help');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await helped(await sendHelp(phone, second.id));
      before = await kept();
    });

    expect(await answerOf(await sendHelp(slow.phone, pet.id))).toBe('409 daily_limit_reached');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await petRow(pet.id)).toEqual(pet);
  });

  it('E06-REQ-41 (R39): the first two of a day, without a row yet: both count', async () => {
    const { world, pet, phone } = await neighbours();
    const second = await seedSick(world.other.id);
    const slow = overtaken(phone, async () => helped(await sendHelp(phone, second.id)));

    const answer = await helped(await sendHelp(slow.phone, pet.id));

    expect(await usesOf(world.kid.id)).toEqual({ help: 2 });
    // What it read, plus 1: it can fall short, and the next read puts it right (R11, A-E06-11).
    expect([1, 2]).toContain(answer.interactions.help.used);
    expect((await pageOf(phone, pet.id)).interactions?.help.used).toBe(2);
  });
});

describe('with a retirement', () => {
  it('E06-REQ-49 (R35): of the owner, before the batch: not_found and nothing saved', async () => {
    const { world, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.other.id);
      before = await kept();
    });

    expect(await answerOf(await sendHelp(slow.phone, pet.id))).toBe('404 not_found');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-49 (R35, D-E02-27): also one that wins in its last attempt, and leaves the Carogotchi alone', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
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

    expect(await answerOf(await sendHelp(slow.phone, pet.id))).toBe('404 not_found');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await petRow(pet.id)).toEqual(pet);
  });

  it('E06-REQ-49 (R36): of who helps, before the batch: unauthenticated and nothing saved', async () => {
    const { world, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.kid.id);
      before = await kept();
    });

    expect(await answerOf(await sendHelp(slow.phone, pet.id))).toBe('401 unauthenticated');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-49 (R35): of the owner, at once: one of the two orders', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const admin = await phoneOf('admin');

    const [helping, retiring] = await Promise.all([
      sendHelp(phone, pet.id),
      retireMember(admin, world.other.id),
    ]);

    expect(retiring.status).toBe(200);
    expect([200, 404]).toContain(helping.status);
    const done = helping.status === 200 ? 1 : 0;
    expect(await helpFacts()).toHaveLength(done);
    expect(await usesOf(world.kid.id)).toEqual(done ? { help: 1 } : {});
    expect(await petRow(pet.id)).toMatchObject({ sick_help_count: done });
  });
});

describe('with a change of the Carogotchi', () => {
  it.each(['before the batch', 'after the permission'])(
    'E06-REQ-49 (R37): it goes to rest %s: not_found and nothing saved',
    async (when) => {
      const { world, phoneOf } = await setUp();
      await seedAdult(world.other.id);
      const pet = await seedAdult(world.other.id, { food: 0, wellbeing: 'sick' });
      const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
      let before: unknown;
      const rests = async () => {
        await success(await sendToRest(own, pet.id));
        before = await kept();
      };
      const slow =
        when === 'before the batch'
          ? overtaken(phone, rests)
          : overtaken(phone, async () => undefined, true, rests);

      expect(await answerOf(await sendHelp(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
    },
  );

  it('E06-REQ-48 (R38): it hatches after the permission: 200 on the baby; judged before, egg', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedReadyEgg(world.other.id, { food: 1000 });
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    await expectStateChanged(await sendHelp(phone, pet.id, 'feed'), 'egg');
    const hooked = hookedStore({
      read: async () => {
        await success(await hatch(own, pet.id, 'Musgo'));
        // Hungry, whatever the figures of a birth are.
        await update('carogotchis', pet.id, { food: 1441 });
      },
    });
    const { clock, seed } = phone.app;
    const slow = sameBrowser(phone, { store: hooked.store, clock, seed });

    const answer = await helped(await sendHelp(slow, pet.id, 'feed'));

    expect(answer.carogotchi).toMatchObject({
      stage: 'baby',
      name: 'Musgo',
      stats: { food: 1441 + 2880 },
      version: 3,
    });
  });
});

it('E06-REQ-41 (R19): the Clan day changes meanwhile: it is of the day of the request', async () => {
  const { world, pet, phone, clock } = await neighbours();
  // One millisecond before midnight in Madrid.
  clock.advance(11 * 60 * MINUTE - 1);
  const slow = overtaken(phone, async () => clock.advance(1));

  const answer = await helped(await sendHelp(slow.phone, pet.id));

  expect(answer.serverNow).toBe(NOW + 11 * 60 * MINUTE - 1);
  expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
  expect(await helpFacts()).toMatchObject([{ clan_day: '2026-01-15' }]);
});

it('E06-REQ-44 (R22): each attempt that is saved is a whole batch, and none is split', async () => {
  const { pet, phone } = await neighbours();
  const sent = recorded(phone);

  for (const kind of KINDS) await helped(await sendHelp(sent.phone, pet.id, kind));

  expect(sent.batches).toHaveLength(3);
  for (const { guards, statements } of sent.batches) {
    expect(guards).toHaveLength(4);
    expect(statements).toHaveLength(3);
  }
});
