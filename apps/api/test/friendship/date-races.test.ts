/**
 * «Twice, and at once» of CONTRACTS-7.1.md (R162 to R169) and the races of the design. `overtaken`
 * places another command between the read of one and its batch; `Promise.all` sends several at once.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { clockOf, DAY, MINUTE, NOW, overtaken, recorded, setUp, stats } from '../collection/setup';
import { answerOf } from '../support/admin';
import { cared, success } from '../support/adoption';
import {
  newCommandId,
  seedAdult,
  seedBaby,
  seedReadyEgg,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import {
  dated,
  dateFacts,
  everythingKept,
  friendships,
  invalid,
  levelUpFacts,
  NOT_FOUND,
  neighbours,
  pairOf,
  ROOMY,
  SPENT,
  seedFriendship,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rowById, rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { retireMember } from '../support/retirement';
import {
  emoted,
  gifted,
  helped,
  outcomeOf,
  sendEmote,
  sendGift,
  sendHelp,
  told,
  usesOf,
} from '../support/social';

beforeEach(resetDatabase);

const petRow = (id: string) => rowById('carogotchis', id);
const count = (outcomes: string[], one: string) => outcomes.filter((each) => each === one).length;

describe('the same `commandId` (R162)', () => {
  it('E07-REQ-21: the saved answer, also when own could not go any more, and on another day', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };
    const first = await success(await sendDate(phone, pet.id, mine.id, command));
    await update('carogotchis', mine.id, { ...stats(0, 0, 0, 0), wellbeing: 'sick' });
    await update('carogotchis', pet.id, { asleep: 1 });
    const before = await everythingKept();

    for (const ahead of [0, 5 * MINUTE, DAY]) {
      const again = await sendDate(clockOf(phone, ahead), pet.id, mine.id, command);
      expect((await success(again)).body).toStrictEqual(first.body);
    }

    expect(await everythingKept()).toEqual(before);
    expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
  });

  it('E07-REQ-21: also after own went to rest', async () => {
    const { world, pet, phone } = await neighbours();
    const [adult] = [await seedAdult(world.kid.id, ROOMY), await seedAdult(world.kid.id)];
    const command = { commandId: newCommandId() };
    const first = await success(await sendDate(phone, pet.id, adult.id, command));
    await success(await sendToRest(phone, adult.id));

    const again = await success(await sendDate(phone, pet.id, adult.id, command));

    expect(again.body).toStrictEqual(first.body);
  });

  it('E07-REQ-21: overtaken by its twin: the same answer, one use, one fact and one effect', async () => {
    const { mine, pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };
    let first: unknown;
    let before: unknown;
    const slow = overtaken(phone, async () => {
      first = (await success(await sendDate(phone, pet.id, mine.id, command))).body;
      before = await everythingKept();
    });

    const second = await success(await sendDate(slow.phone, pet.id, mine.id, command));

    expect(first).toBeDefined();
    expect(second.body).toStrictEqual(first);
    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-21 (R169): ten at once: the same answer ten times', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => sendDate(phone, pet.id, mine.id, command)),
    );

    const bodies = [];
    for (const response of answers) bodies.push((await success(response)).body);
    for (const body of bodies) expect(body).toStrictEqual(bodies[0]);
    expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
    expect(await dateFacts()).toHaveLength(1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await friendships()).toMatchObject([{ points: 2, version: 1 }]);
    for (const { id } of [mine, pet]) {
      expect(await petRow(id)).toMatchObject({ happiness: 3440, version: 2 });
    }
  });

  it('E07-REQ-21: for something else it is validation_failed', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const [second, theirs] = [
      await seedBaby(world.kid.id, ROOMY),
      await seedBaby(world.other.id, ROOMY),
    ];
    const command = { commandId: newCommandId() };
    await success(await sendDate(phone, pet.id, mine.id, command));
    const before = await everythingKept();

    for (const sent of [
      await sendDate(phone, pet.id, second.id, command),
      // Before `memberId` and before looking for the one that goes (R149).
      await sendDate(phone, pet.id, mine.id, { ...command, memberId: world.tutor.id }),
      await sendDate(phone, pet.id, theirs.id, command),
      await sendDate(phone, theirs.id, mine.id, command),
      await sendHelp(phone, pet.id, 'feed', command),
      await sendEmote(phone, pet.id, 'hola', command),
    ]) {
      expect(await told(sent)).toEqual(invalid('commandId'));
    }

    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-21: of another Member, the same `commandId` is another one', async () => {
    const { mine, pet, phone, phoneOf } = await neighbours();
    const command = { commandId: newCommandId() };
    await dated(await sendDate(phone, pet.id, mine.id, command));
    await dated(await sendDate(await phoneOf('other'), mine.id, pet.id, command));
    expect(await dateFacts()).toHaveLength(2);
  });

  it.each(['rests', 'is of a retired Member'])(
    'E07-REQ-12, E07-REQ-21 (race 14): the visited one %s: not_found, although it was had',
    async (how) => {
      const { world, mine, phone, phoneOf, retire } = await neighbours();
      const pet = await seedAdult(world.other.id, ROOMY);
      await seedAdult(world.other.id);
      const command = { commandId: newCommandId() };
      await success(await sendDate(phone, pet.id, mine.id, command));
      if (how === 'rests') await success(await sendToRest(await phoneOf('other'), pet.id));
      else await retire(world.other.id);
      const before = await everythingKept();

      expect(await told(await sendDate(phone, pet.id, mine.id, command))).toEqual(NOT_FOUND);

      expect(await everythingKept()).toEqual(before);
      expect(await friendships()).toMatchObject([{ points: 2 }]);
    },
  );
});

describe('three attempts (R163)', () => {
  it.each(['own', 'the visited one', 'the pair'] as const)(
    'E07-REQ-22: %s never stops changing: `conflict`, nothing saved, and the same `commandId` works',
    async (which) => {
      const { world, mine, pet, phone } = await neighbours();
      const row = await seedFriendship(mine, pet, 6);
      const [table, id] =
        which === 'the pair'
          ? (['friendships', row.id] as const)
          : (['carogotchis', which === 'own' ? mine.id : pet.id] as const);
      let version = 1;
      const slow = overtaken(
        phone,
        async () => {
          version += 1;
          await update(table, id, { version });
        },
        false,
      );
      const command = { commandId: newCommandId() };
      const before = await everythingKept();

      const sent = await sendDate(slow.phone, pet.id, mine.id, command);

      expect(await answerOf(sent)).toBe('409 conflict');
      expect(slow.guardedBatches()).toBe(3);
      const touched = (found: typeof before) => ({
        ...found,
        carogotchis: found.carogotchis.map(({ version: _, ...rest }) => rest),
        friendships: found.friendships.map(({ version: _, ...rest }) => rest),
      });
      expect(touched(await everythingKept())).toEqual(touched(before));

      await dated(await sendDate(phone, pet.id, mine.id, command));
      expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
      expect(await friendships()).toMatchObject([{ points: 8 }]);
    },
  );
});

describe('the same pair, from both sides (R164)', () => {
  it.each([
    ['the first date', undefined, 4, 1, 2],
    ['a later one', 5, 9, 2, 3],
  ])(
    'E07-REQ-23: %s: the second one starts again and adds to the row',
    async (_, before, points, level, version) => {
      const { mine, pet, phone, phoneOf } = await neighbours();
      if (before !== undefined) await seedFriendship(mine, pet, before);
      const own = await phoneOf('other');
      let first: Awaited<ReturnType<typeof dated>> | undefined;
      const slow = overtaken(phone, async () => {
        first = await dated(await sendDate(own, mine.id, pet.id));
      });

      const second = await dated(await sendDate(slow.phone, pet.id, mine.id));

      expect(slow.guardedBatches()).toBe(2);
      expect(first?.friendship.points).toBe(points - 2);
      expect(second.friendship).toMatchObject({ points, level });
      expect(await friendships()).toMatchObject([{ ...pairOf(mine, pet), points, level, version }]);
      for (const { id } of [mine, pet]) {
        expect(await petRow(id)).toMatchObject({ happiness: 4880, version: 3 });
      }
    },
  );

  it('E07-REQ-23: at the same instant: 200 for both, one row, and one of them fills the heart', async () => {
    const { mine, pet, phone, phoneOf } = await neighbours();
    const own = await phoneOf('other');

    const answers = await Promise.all([
      sendDate(phone, pet.id, mine.id),
      sendDate(own, mine.id, pet.id),
    ]);

    const found = [];
    for (const response of answers) found.push((await dated(response)).friendship);
    expect(found.map(({ points }) => points).sort()).toEqual([2, 4]);
    expect(found.filter(({ leveledUp }) => leveledUp)).toMatchObject([{ points: 4, level: 1 }]);
    expect(await friendships()).toMatchObject([
      { ...pairOf(mine, pet), points: 4, level: 1, version: 2 },
    ]);
    expect(await dateFacts()).toHaveLength(2);
    expect(await levelUpFacts()).toHaveLength(1);
  });

  it('E07-REQ-23 (R157): the row alone appears meanwhile: its unique key starts it again', async () => {
    const { mine, pet, phone } = await neighbours();
    // No command does this: neither Carogotchi changes, so that only the key is in the way.
    let row: Awaited<ReturnType<typeof seedFriendship>> | undefined;
    const slow = overtaken(phone, async () => {
      row = await seedFriendship(mine, pet, 6);
    });

    const { friendship } = await dated(await sendDate(slow.phone, pet.id, mine.id));

    expect(slow.guardedBatches()).toBe(2);
    expect(friendship).toMatchObject({ points: 8, level: 2, leveledUp: true });
    expect(await friendships()).toMatchObject([{ id: row?.id, points: 8, version: 2 }]);
  });

  it('E07-REQ-22 (R157): the row alone changes meanwhile: its `version` starts it again', async () => {
    const { mine, pet, phone } = await neighbours();
    const row = await seedFriendship(mine, pet, 2);
    const slow = overtaken(phone, () =>
      update('friendships', row.id, { points: 10, level: 2, version: 2 }),
    );

    const { friendship } = await dated(await sendDate(slow.phone, pet.id, mine.id));

    expect(friendship).toMatchObject({ points: 12, level: 3, leveledUp: true });
    expect(await friendships()).toMatchObject([{ points: 12, level: 3, version: 3 }]);
  });
});

describe('two Members with the same visited one (R165)', () => {
  it.each(['one before the batch of the other', 'at the same instant'])(
    'E07-REQ-22: %s: 200 for both, and one row for each pair',
    async (when) => {
      const { world, mine, pet, phone, phoneOf } = await neighbours();
      const cousin = await seedBaby(world.tutor.id, ROOMY);
      const tutor = await phoneOf('tutor');
      const second = () => sendDate(tutor, pet.id, cousin.id);

      if (when === 'at the same instant') {
        for (const sent of await Promise.all([sendDate(phone, pet.id, mine.id), second()])) {
          await dated(sent);
        }
      } else {
        const slow = overtaken(phone, async () => dated(await second()));
        await dated(await sendDate(slow.phone, pet.id, mine.id));
      }

      const found = await friendships();
      expect(found).toHaveLength(2);
      for (const own of [mine, cousin]) {
        expect(found).toContainEqual(expect.objectContaining({ ...pairOf(own, pet), points: 2 }));
      }
      expect(await petRow(pet.id)).toMatchObject({ happiness: 4880, version: 3 });
    },
  );
});

describe('something else meanwhile (R166)', () => {
  it('E07-REQ-22: a help to the visited one: the date goes on top', async () => {
    const { pet, mine, phone, phoneOf } = await neighbours();
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => helped(await sendHelp(tutor, pet.id, 'feed')));

    const { carogotchi } = await dated(await sendDate(slow.phone, pet.id, mine.id));

    expect(carogotchi).toMatchObject({ stats: { food: 5760, happiness: 3440 }, version: 3 });
  });

  it('E07-REQ-22: a gift of food to own, by another', async () => {
    const { world, pet, mine, phone, phoneOf } = await neighbours();
    await seedStack(world.other.id, 'galleta', 1);
    const other = await phoneOf('other');
    const slow = overtaken(phone, async () => gifted(await sendGift(other, mine.id, 'galleta')));

    const { own } = await dated(await sendDate(slow.phone, pet.id, mine.id));

    // 2000, the 1440 of a `galleta` and the 1440 of the date.
    expect(own).toMatchObject({ stats: { happiness: 4880 }, version: 3 });
  });

  it('E07-REQ-22: a care of its owner that takes it out of sad: it is worth what fits now', async () => {
    const low = { food: 1000, wellbeing: 'sad', sad_since: NOW - MINUTE } as const;
    const { mine, pet, phone, phoneOf } = await neighbours({}, low);
    const own = await phoneOf('other');
    const slow = overtaken(phone, async () => cared(await takeCare(own, pet.id, 'feed')));

    const { friendship } = await dated(await sendDate(slow.phone, pet.id, mine.id));

    expect(friendship.points).toBe(2);
    expect(await dateFacts()).toMatchObject([{ payload: { points: 2, level: 0 } }]);
  });

  it('E07-REQ-22: and the other way round: a help and a care are done over the date', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    const tutor = await phoneOf('tutor');
    const slow = overtaken(tutor, async () => dated(await sendDate(phone, pet.id, mine.id)));
    const { carogotchi } = await helped(await sendHelp(slow.phone, pet.id, 'cheer'));
    // 2000, the 1440 of the date and the 2880 of a help, up to the cap.
    expect(carogotchi).toMatchObject({ stats: { happiness: 5760 }, version: 3 });

    const [own, cousin] = [await phoneOf('kid'), await seedBaby(world.tutor.id, ROOMY)];
    const late = overtaken(own, async () => dated(await sendDate(tutor, mine.id, cousin.id)));
    await cared(await takeCare(late.phone, mine.id, 'clean'));
    expect(await petRow(mine.id)).toMatchObject({ happiness: 4880, version: 4 });
  });

  it('E07-REQ-22: a date, a help, a gift and an Emote of one Member at once: the four are done', async () => {
    const { world, mine, pet, phone } = await neighbours();
    await seedStack(world.kid.id, 'pelota', 1);

    const answers = await Promise.all([
      sendDate(phone, pet.id, mine.id),
      sendHelp(phone, pet.id, 'clean'),
      sendGift(phone, pet.id, 'pelota'),
      sendEmote(phone, pet.id),
    ]);

    expect(await Promise.all(answers.map(outcomeOf))).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(await usesOf(world.kid.id)).toEqual({ date: 1, help: 1, gift: 1, emote: 1 });
    expect(await petRow(pet.id)).toMatchObject({ hygiene: 5760, happiness: 3440, version: 3 });
  });

  it('E07-REQ-22: an Emote to the visited one is not in its way', async () => {
    const { mine, pet, phone, phoneOf } = await neighbours();
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () => emoted(await sendEmote(tutor, pet.id)));

    await dated(await sendDate(slow.phone, pet.id, mine.id));

    expect(slow.guardedBatches()).toBe(1);
  });
});

describe('own cannot go any more (R167)', () => {
  it.each(['goes to rest', 'sleeps', 'falls sick'])(
    'E07-REQ-22: it %s before the batch, or after the permission: own_unavailable, nothing saved',
    async (how) => {
      for (const when of ['before the batch', 'after the permission']) {
        await resetDatabase();
        const { world, pet, phone } = await neighbours();
        await seedAdult(world.kid.id);
        const own = await seedAdult(world.kid.id, ROOMY);
        let before: unknown;
        const change = async () => {
          if (how === 'goes to rest') await success(await sendToRest(phone, own.id));
          if (how === 'sleeps') await cared(await takeCare(phone, own.id, 'sleep'));
          if (how === 'falls sick') {
            await update('carogotchis', own.id, { wellbeing: 'sick', version: 2 });
          }
          before = await everythingKept();
        };
        const slow =
          when === 'before the batch'
            ? overtaken(phone, change)
            : overtaken(phone, async () => undefined, true, change);

        const sent = await sendDate(slow.phone, pet.id, own.id);

        expect(await told(sent), when).toEqual(stateChanged('own_unavailable'));
        expect(before, when).toBeDefined();
        expect(await everythingKept(), when).toEqual(before);
      }
    },
  );
});

describe('the visited one cannot be visited any more (R168)', () => {
  it.each([
    ['sleeps', stateChanged('asleep')],
    ['goes to rest', NOT_FOUND],
  ])('E07-REQ-22: it %s before the batch: nothing saved', async (how, refusal) => {
    const { world, mine, phone, phoneOf } = await neighbours();
    const pet = await seedAdult(world.other.id, ROOMY);
    await seedAdult(world.other.id);
    const own = await phoneOf('other');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      if (how === 'sleeps') await cared(await takeCare(own, pet.id, 'sleep'));
      else await success(await sendToRest(own, pet.id));
      before = await everythingKept();
    });

    expect(await told(await sendDate(slow.phone, pet.id, mine.id))).toEqual(refusal);

    expect(before).toBeDefined();
    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-22: its owner is retired before the batch: not_found, nothing saved', async () => {
    const { world, mine, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.other.id);
      before = await everythingKept();
    });

    expect(await told(await sendDate(slow.phone, pet.id, mine.id))).toEqual(NOT_FOUND);

    expect(before).toBeDefined();
    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-22: also by a retirement that wins in its last attempt, and leaves the Carogotchi alone', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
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
      before = await everythingKept();
    });

    expect(await told(await sendDate(slow.phone, pet.id, mine.id))).toEqual(NOT_FOUND);

    expect(before).toBeDefined();
    expect(await everythingKept()).toEqual(before);
    // Only `memberActive` of its owner tells it: `version` is the same (R157).
    expect(await petRow(pet.id)).toEqual(pet);
  });

  it('E07-REQ-22: whoever asks is retired before the batch: unauthenticated, nothing saved', async () => {
    const { world, mine, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.kid.id);
      before = await everythingKept();
    });

    expect(await answerOf(await sendDate(slow.phone, pet.id, mine.id))).toBe('401 unauthenticated');

    expect(before).toBeDefined();
    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-22: its owner is retired at the same instant: one of the two orders', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    const admin = await phoneOf('admin');

    const [sent, retiring] = await Promise.all([
      sendDate(phone, pet.id, mine.id),
      retireMember(admin, world.other.id),
    ]);

    expect(retiring.status).toBe(200);
    expect([200, 404]).toContain(sent.status);
    const done = sent.status === 200;
    expect(await dateFacts()).toHaveLength(done ? 1 : 0);
    expect(await friendships()).toHaveLength(done ? 1 : 0);
    expect(await usesOf(world.kid.id)).toEqual(done ? { date: 1 } : {});
  });
});

describe('several of one Member at once (R169)', () => {
  it.each(['with ten Carogotchis', 'with the same one'])(
    'E07-REQ-16, E07-REQ-22: ten %s: exactly one, with one use, one fact and one effect',
    async (where) => {
      const { world, mine, pet, phone } = await neighbours();
      const owners = [world.other, world.otherTutor, world.tutor, world.admin];
      const pets: { id: string }[] = [];
      for (let at = 0; at < 10; at += 1) {
        const owner = owners[at % owners.length] as { id: string };
        pets.push(where === 'with the same one' ? pet : await seedBaby(owner.id, ROOMY));
      }

      const answers = await Promise.all(pets.map(({ id }) => sendDate(phone, id, mine.id)));

      const outcomes = await Promise.all(answers.map(outcomeOf));
      expect(count(outcomes, 'ok')).toBe(1);
      // `conflict` only after three attempts.
      expect(count(outcomes, 'daily_limit_reached') + count(outcomes, 'conflict')).toBe(9);
      expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
      expect(await dateFacts()).toHaveLength(1);
      expect(await friendships()).toMatchObject([{ points: 2, version: 1 }]);
      expect(await rows('command_receipts')).toHaveLength(1);
      expect(await petRow(mine.id)).toMatchObject({ happiness: 3440, version: 2 });
    },
  );

  it('E07-REQ-16, E07-REQ-22 (R155): with another pair before the batch: only `usageBelow` is in its way', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const [second, cousin] = [
      await seedBaby(world.kid.id, ROOMY),
      await seedBaby(world.tutor.id, ROOMY),
    ];
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await dated(await sendDate(phone, cousin.id, second.id));
      before = await everythingKept();
    });

    expect(await told(await sendDate(slow.phone, pet.id, mine.id))).toEqual(SPENT);

    expect(before).toBeDefined();
    expect(await everythingKept()).toEqual(before);
  });
});

it('E07-REQ-16 (R153, race 12): the Clan day changes meanwhile: it is of the day of the request', async () => {
  const { world, clock, mine, pet, phone } = await neighbours();
  // One millisecond before midnight in Madrid.
  clock.advance(11 * 60 * MINUTE - 1);
  const slow = overtaken(phone, async () => clock.advance(1));

  const { serverNow } = await dated(await sendDate(slow.phone, pet.id, mine.id));

  expect(serverNow).toBe(NOW + 11 * 60 * MINUTE - 1);
  expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
  expect(await dateFacts()).toMatchObject([{ clan_day: '2026-01-15' }]);
});

it('E07-REQ-22 (D-E06-17): it changes after the permission: another attempt, over what it is now', async () => {
  const { mine, pet, phone } = await neighbours();
  const slow = overtaken(
    phone,
    async () => undefined,
    true,
    () => update('carogotchis', pet.id, { hygiene: 4000, version: 2 }),
  );

  const { carogotchi } = await dated(await sendDate(slow.phone, pet.id, mine.id));

  expect(carogotchi).toMatchObject({ stats: { hygiene: 4000 }, version: 3 });
});

it('E07-REQ-17: a date that is refused sends no batch with guards', async () => {
  const { world, phoneOf } = await setUp();
  const [mine, egg] = [await seedBaby(world.kid.id), await seedReadyEgg(world.other.id)];
  const sent = recorded(await phoneOf('kid'));
  expect(await told(await sendDate(sent.phone, egg.id, mine.id))).toEqual(stateChanged('egg'));
  expect(sent.batches).toEqual([]);
});
