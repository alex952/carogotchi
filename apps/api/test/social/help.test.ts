/** `POST /api/carogotchis/{id}/help`: what it answers and what it saves (R9 to R11 and R22 to R26). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DAY,
  expectRefusal,
  kept,
  MINUTE,
  NOW,
  recorded,
  setUp,
  stats,
  tableOf,
} from '../collection/setup';
import { answerOf } from '../support/admin';
import { cared, success } from '../support/adoption';
import { factLines, idsOf, NEGLECT } from '../support/care';
import {
  bringHome,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  MINUTES_TO_GROW,
  newCommandId,
  renamePet,
  seedAdult,
  seedBaby,
  seedStreak,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rowById, rows, update } from '../support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { clanDay, guards, LOG_KEYS } from '../support/seams';
import {
  clanOf,
  factsOfType,
  helped,
  helpFacts,
  KINDS,
  LIMITS,
  POINTS_OF,
  pageOf,
  pagePath,
  STAT_OF,
  seedNeedy,
  seedSick,
  sendGift,
  sendHelp,
  usesOf,
} from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type Seed = Parameters<typeof seedSick>[1];

/** The kid and one of the other Family that is sick, with nothing left. */
async function neighbours(seed: Seed = {}) {
  const context = await setUp();
  const pet = await seedSick(context.world.other.id, seed);
  const stored = async () => {
    const row = await rowById('carogotchis', pet.id);
    if (!row) throw new Error('the Carogotchi is gone');
    return row;
  };
  return { ...context, pet, stored, phone: await context.phoneOf('kid') };
}

describe('what it answers and saves', () => {
  it('E06-REQ-36, E06-REQ-44, E06-REQ-45 (R9 to R11, R22, R23): all of it, column by column', async () => {
    const { world, pet, phone } = await neighbours();
    const { kid, other, familyA, familyB } = world;
    await forgetStreak(kid.id);
    await forgetItemGrants(kid.id);
    await forgetStreak(other.id);
    await forgetItemGrants(other.id);
    await forgetEvolveEgg(pet.id);
    await seedUsage(kid.id, 1, NOW, 'gift');
    await seedUsage(kid.id, 2, NOW, 'emote');
    const before = await kept();
    const commandId = newCommandId();

    const { body } = await success(await sendHelp(phone, pet.id, 'feed', { commandId }));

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
        stats: stats(2880, 0, 0, 0),
        meters: stats(2, 0, 0, 0),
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
    });
    const after = await kept();
    const [made, ...more] = after.activity;
    expect(more, 'and no `care.performed`').toEqual([]);
    expect(made).toEqual({
      seq: expect.any(Number),
      id: expect.stringMatching(UUID_V4),
      type: 'interaction.help',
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
      payload: { kind: 'feed' },
    });
    const [receipt, ...others] = after.receipts;
    expect(others).toEqual([]);
    expect(receipt).toMatchObject({
      member_id: kid.id,
      command_id: commandId,
      status: 200,
      created_at: NOW,
    });
    expect(JSON.parse(String(receipt?.response))).toStrictEqual(body);
    // Neither streak, item, egg nor security event, for either of the two (R21, D-E06-38).
    expect(after).toEqual({
      ...before,
      carogotchis: [{ ...pet, food: 2880, sick_help_count: 1, version: 2 }],
      activity: [made],
      receipts: [receipt],
      usage: expect.arrayContaining([
        ...before.usage,
        { member_id: kid.id, usage_type: 'help', clan_day: clanDay(NOW), count: 1 },
      ]),
    });
    expect(after.usage).toHaveLength(before.usage.length + 1);
  });

  it.each(KINDS)('E06-REQ-27, E06-REQ-35, E06-REQ-45: «%s» to one that is sad', async (kind) => {
    const { world, phoneOf } = await setUp();
    const stat = STAT_OF[kind];
    const seed = { ...stats(5000, 5000, 5000, 5000), [stat]: 1000, version: 7 };
    const pet = await seedNeedy(world.other.id, seed);

    const answer = await helped(await sendHelp(await phoneOf('kid'), pet.id, kind));

    const value = 1000 + POINTS_OF[kind];
    expect(answer).toMatchObject({
      carogotchi: { wellbeing: 'well', stats: { [stat]: value, energy: 5000 }, version: 8 },
      transitions: [],
    });
    expect(await rowById('carogotchis', pet.id)).toEqual({
      ...pet,
      [stat]: value,
      wellbeing: 'well',
      sad_since: null,
      version: 8,
    });
    expect((await facts()).map((fact) => [(fact as { type?: string }).type, fact.payload])).toEqual(
      [['interaction.help', { kind }]],
    );
  });

  it('E06-REQ-44 (R22): goes in one batch, with its guards and statements in order', async () => {
    const { world, pet, phone } = await neighbours({ version: 4 });
    const sent = recorded(phone);

    await helped(await sendHelp(sent.phone, pet.id));

    expect(sent.batches).toHaveLength(1);
    const [batch] = sent.batches;
    expect(batch?.guards).toEqual([
      guards.memberActive(world.kid.id),
      guards.memberActive(world.other.id),
      guards.versionIs('carogotchis', pet.id, 4),
      guards.usageBelow(world.kid.id, clanDay(NOW), LIMITS.help, 'help'),
    ]);
    expect(batch?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'daily_usage',
      'command_receipts',
    ]);
    expect(batch?.facts?.map(({ type }) => type)).toEqual(['interaction.help']);
  });

  it('E06-REQ-44: if any part of the batch cannot be saved, nothing is', async () => {
    const { pet, phone } = await neighbours();
    const before = await kept();
    captureConsole();
    await testEnv.DB.prepare(
      "CREATE TRIGGER refuse_helps BEFORE INSERT ON activity BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
    ).run();
    try {
      expect((await sendHelp(phone, pet.id)).status).toBeGreaterThanOrEqual(400);
    } finally {
      await testEnv.DB.prepare('DROP TRIGGER refuse_helps').run();
    }
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-36 (R9, R11): the answer is what a visit reads next', async () => {
    const { world, phoneOf } = await setUp();
    const phone = await phoneOf('kid');
    const pets = [
      await seedSick(world.other.id),
      await seedSick(world.other.id, { ...stats(6000, 0, 0, 0), sick_help_count: 2 }),
      // A help leaves it full, so that the same one is not needed any more.
      await seedNeedy(world.other.id, stats(4000, 1000, 5000, 5000)),
    ];
    const kinds = [];

    for (const { id } of pets) {
      const answer = await helped(await sendHelp(phone, id, 'feed'));
      const { carogotchi, interactions } = await pageOf(phone, id);
      expect(answer.carogotchi).toEqual(carogotchi);
      expect(answer.interactions).toEqual(interactions);
      kinds.push(answer.interactions.help);
    }

    // Of the Carogotchi as it is left, and not as it was (PINNED); nor do they tell the limit.
    expect(kinds).toEqual([
      { used: 1, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
      { used: 2, max: 3, kinds: { feed: 'not_needed', clean: 'ok', cheer: 'ok' } },
      { used: 3, max: 3, kinds: { feed: 'not_needed', clean: 'ok', cheer: 'ok' } },
    ]);
  });

  it('E06-REQ-36 (R9): one that could grow says so, and not what its owner can do', async () => {
    const { pet, phone } = await neighbours({ growth_minutes: MINUTES_TO_GROW });

    const { body } = await success(await sendHelp(phone, pet.id));

    expect(body.carogotchi).toMatchObject({ evolveReady: true });
    expect(body.carogotchi).not.toHaveProperty('actions');
  });

  it('E06-REQ-45 (R23): never happens before what was last saved of it', async () => {
    const { pet, phone } = await neighbours({
      last_updated_at: NOW + 5 * MINUTE,
      sick_help_count: 2,
    });

    const answer = await helped(await sendHelp(phone, pet.id));

    expect(answer).toMatchObject({
      serverNow: NOW,
      transitions: [{ occurredAt: NOW + 5 * MINUTE }],
    });
    for (const fact of await facts()) {
      expect(fact).toMatchObject({ occurred_at: NOW + 5 * MINUTE, recorded_at: NOW });
    }
  });
});

describe('one that is sick', () => {
  it('E06-REQ-31 to E06-REQ-33, E06-REQ-46, E06-REQ-60: one person heals it with three, without its owner', async () => {
    const { world, pet, phone, stored } = await neighbours();
    const { kid, other, familyA, familyB } = world;

    for (const [at, kind] of (['feed', 'clean'] as const).entries()) {
      const answer = await helped(await sendHelp(phone, pet.id, kind));
      expect(answer).toMatchObject({ carogotchi: { wellbeing: 'sick' }, transitions: [] });
      expect(await stored()).toMatchObject({ wellbeing: 'sick', sick_help_count: at + 1 });
    }
    const last = await helped(await sendHelp(phone, pet.id, 'cheer'));

    expect(last.transitions).toStrictEqual([
      { type: 'carogotchi.recovered', occurredAt: NOW, by: 'help' },
    ]);
    expect(last.carogotchi).toMatchObject({
      wellbeing: 'well',
      stats: stats(2880, 4320, 2880, 2880),
      version: 4,
    });
    expect(await stored()).toEqual({
      ...pet,
      ...stats(2880, 4320, 2880, 2880),
      wellbeing: 'well',
      version: 4,
    });
    const told = await facts();
    expect(told.map((fact) => (fact as { type?: string }).type)).toEqual([
      'interaction.help',
      'interaction.help',
      'interaction.help',
      'carogotchi.recovered',
    ]);
    expect(told.at(-1)).toEqual({
      seq: expect.any(Number),
      id: `carogotchi.recovered:${pet.id}:${NOW}`,
      type: 'carogotchi.recovered',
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
      payload: { by: 'help' },
    });

    // «Verify» of the story: there is no fourth one today.
    expect(await answerOf(await sendHelp(phone, pet.id, 'feed'))).toBe('409 daily_limit_reached');
  });

  it('E06-REQ-46 (R22): the one that heals goes in one batch, and its two facts in order', async () => {
    const { pet, phone } = await neighbours({ sick_help_count: 2 });
    const sent = recorded(phone);

    await helped(await sendHelp(sent.phone, pet.id));

    expect(sent.batches.map(({ facts: saved }) => saved?.map(({ type }) => type))).toEqual([
      ['interaction.help', 'carogotchi.recovered'],
    ]);
  });

  it('E06-REQ-32, E06-REQ-46: two people, on two days, and it is of whoever gives the third', async () => {
    const { world, pet, clock, stored, phoneOf } = await neighbours();

    await helped(await sendHelp(await phoneOf('kid'), pet.id, 'feed'));
    clock.advance(DAY);
    await helped(await sendHelp(await phoneOf('otherTutor'), pet.id, 'clean'));
    expect(await stored()).toMatchObject({
      ...stats(0, 4320, 0, 0),
      wellbeing: 'sick',
      sick_help_count: 2,
    });
    clock.advance(DAY);
    const last = await helped(await sendHelp(await phoneOf('kid'), pet.id, 'cheer'));

    // Example C of the design.
    expect(last.carogotchi).toMatchObject({
      wellbeing: 'well',
      stats: stats(2880, 2880, 2880, 2880),
    });
    expect(await factsOfType('carogotchi.recovered')).toMatchObject([
      { actor_member_id: world.kid.id, clan_day: clanDay(NOW + 2 * DAY), payload: { by: 'help' } },
    ]);
    expect(
      (await helpFacts()).map((fact) => (fact as Record<string, unknown>).actor_member_id),
    ).toEqual([world.kid.id, world.otherTutor.id, world.kid.id]);
  });

  it('E06-REQ-30 (R127): its full meter does not refuse a help, which counts and adds nothing', async () => {
    const { pet, phone, stored } = await neighbours(stats(7000, 5000, 5000, 5000));

    const answer = await helped(await sendHelp(phone, pet.id, 'feed'));

    expect(answer.carogotchi.stats.food).toBe(7000);
    expect(answer.interactions.help.kinds.feed).toBe('ok');
    expect(await stored()).toMatchObject({ food: 7000, sick_help_count: 1 });
  });

  it.each(['alone', 'with a medicine'])(
    'E06-REQ-34 (R7): «Curar» of its owner %s sets the count to 0, and it falls sick again from there',
    async (how) => {
      const { world, pet, clock, stored, phoneOf } = await neighbours();
      const phone = await phoneOf('kid');
      await helped(await sendHelp(phone, pet.id, 'feed'));
      await helped(await sendHelp(phone, pet.id, 'clean'));
      expect(await stored()).toMatchObject({ sick_help_count: 2 });
      await seedStack(world.other.id, 'tirita', 1);

      const own = await phoneOf('other');
      const healed = await cared(
        how === 'alone'
          ? await takeCare(own, pet.id, 'heal')
          : await takeCareWith(own, pet.id, 'heal', 'tirita'),
      );

      expect(healed.transitions).toMatchObject([{ type: 'carogotchi.recovered', by: 'owner' }]);
      expect(await stored()).toMatchObject({ wellbeing: 'well', sick_help_count: 0 });
      const recoveries = await factsOfType('carogotchi.recovered');
      expect(recoveries).toMatchObject([
        { actor_member_id: world.other.id, payload: { by: 'owner' } },
      ]);

      clock.advance(4 * DAY);
      const again = await helped(await sendHelp(await phoneOf('kid'), pet.id, 'feed'));
      expect(again.carogotchi.wellbeing).toBe('sick');
      expect(await stored()).toMatchObject({ sick_help_count: 1 });
    },
  );

  it('E06-REQ-34: healed by helps, it falls sick again from 0 too', async () => {
    const { pet, clock, stored, phoneOf } = await neighbours({ sick_help_count: 2 });
    await helped(await sendHelp(await phoneOf('kid'), pet.id));

    clock.advance(4 * DAY);
    const again = await helped(await sendHelp(await phoneOf('kid'), pet.id));

    expect(again.carogotchi.wellbeing).toBe('sick');
    expect(await stored()).toMatchObject({ sick_help_count: 1 });
  });

  it('E06-REQ-31 (R7, R8): whatever else its owner does keeps the count, and so do a new name and a retirement', async () => {
    const { world, clock, phoneOf, retire, reactivate } = await setUp();
    await seedAdult(world.kid.id);
    const pet = await seedSick(world.kid.id, {
      stage: 'adult',
      evolved_at: NOW,
      sick_help_count: 2,
    });
    const count = async () => (await rowById('carogotchis', pet.id))?.sick_help_count;
    const own = await phoneOf('kid');

    await success(await takeCare(own, pet.id, 'feed'));
    expect(await count(), 'fed').toBe(2);
    await success(await renamePet(await phoneOf('admin'), pet.id, 'Musgo'));
    expect(await count(), 'renamed').toBe(2);
    await success(await sendToRest(own, pet.id));
    expect(await count(), 'at rest').toBe(2);
    await success(await bringHome(own, pet.id));
    expect(await count(), 'back home').toBe(2);
    await retire();
    expect(await count(), 'its owner retired').toBe(2);
    clock.advance(DAY);
    await reactivate();
    expect(await count(), 'its owner back').toBe(2);

    const last = await helped(await sendHelp(await phoneOf('other'), pet.id));
    expect(last.transitions.at(-1)).toMatchObject({ type: 'carogotchi.recovered', by: 'help' });
  });
});

describe('what time had left to save', () => {
  it('E06-REQ-44 (R10, R22): goes first and is of nobody', async () => {
    const { world, phoneOf } = await setUp();
    const from = NOW - 3400 * MINUTE;
    const pet = await seedBaby(world.other.id, { last_updated_at: from });
    const pending = [NEGLECT.sad(from), NEGLECT.sick(from)];

    const answer = await helped(await sendHelp(await phoneOf('kid'), pet.id));

    expect(answer.transitions).toStrictEqual(pending);
    expect(answer.carogotchi).toMatchObject({ wellbeing: 'sick', stats: { food: 2880 } });
    expect(await factLines()).toEqual([
      ...pending.map(({ type, occurredAt }) => ({
        type,
        actor: null,
        at: occurredAt,
        recorded: NOW,
        payload: type === 'carogotchi.became_sad' ? { stats: ['food', 'happiness'] } : {},
      })),
      {
        type: 'interaction.help',
        actor: world.kid.id,
        at: NOW,
        recorded: NOW,
        payload: { kind: 'feed' },
      },
    ]);
    expect((await facts()).slice(0, 2).map((fact) => (fact as { id?: unknown }).id)).toEqual(
      idsOf(pet.id, pending),
    );
    for (const fact of (await facts()).slice(0, 2)) {
      expect(fact).toMatchObject({
        actor_family_id: null,
        owner_member_id: world.other.id,
        owner_family_id: world.familyB.id,
      });
    }
    // Example H: it had fallen sick by itself, so this help is the first one.
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ sick_help_count: 1, version: 2 });
  });

  it('E06-REQ-44, E06-REQ-46 (R10): before the recovery too, by the instant of each', async () => {
    const { world, phoneOf } = await setUp();
    // No rule leaves one that is sad with a count: only so does one help save the three.
    const pet = await seedNeedy(world.other.id, {
      sad_since: NOW - 1500 * MINUTE,
      last_updated_at: NOW - 100 * MINUTE,
      sick_help_count: 2,
    });

    const answer = await helped(await sendHelp(await phoneOf('kid'), pet.id));

    expect(answer.transitions).toStrictEqual([
      { type: 'carogotchi.became_sick', occurredAt: NOW - 60 * MINUTE },
      { type: 'carogotchi.recovered', occurredAt: NOW, by: 'help' },
    ]);
    expect((await factLines()).map(({ type, actor }) => [type, actor])).toEqual([
      ['carogotchi.became_sick', null],
      ['interaction.help', world.kid.id],
      ['carogotchi.recovered', world.kid.id],
    ]);
  });

  it('E06-REQ-28: one that has slept enough by now is awake, and is helped', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedAdult(world.other.id, {
      asleep: 1,
      ...stats(3000, 3000, 3000, 7000),
      last_updated_at: NOW - 200 * MINUTE,
    });

    const answer = await helped(await sendHelp(await phoneOf('kid'), pet.id));

    expect(answer.carogotchi.asleep).toBe(false);
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ asleep: 0 });
  });

  it('E06-REQ-42 (R17): a refusal does not save it', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedAdult(world.other.id, {
      asleep: 1,
      ...stats(1500, 7200, 7200, 100),
      last_updated_at: NOW - 200 * MINUTE,
    });
    const phone = await phoneOf('kid');

    await expectRefusal(() => sendHelp(phone, pet.id), 'asleep');

    // It was indeed sad by now.
    expect((await pageOf(phone, pet.id)).carogotchi.wellbeing).toBe('sad');
  });
});

describe('what is told of it', () => {
  it('E06-REQ-55 (R26, D-E06-37): its owner sees the new state, and not who did it', async () => {
    const { world, pet, phone, phoneOf } = await neighbours({ sick_help_count: 2 });
    const own = await phoneOf('other');
    const third = await phoneOf('otherTutor');

    await helped(await sendHelp(phone, pet.id, 'clean'));

    const mine = await success(await own.get('/api/carogotchis'));
    expect(mine.body).toMatchObject({
      carogotchis: [{ id: pet.id, wellbeing: 'well', stats: stats(2880, 4320, 2880, 2880) }],
    });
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
    // The Clan names every Member: its keys are those of 6.1, and none says who helps.
    await clanOf(own);
    const care = await success(await takeCare(own, pet.id, 'feed'));
    expect(JSON.stringify(care.body)).not.toContain(world.kid.id);
  });

  it('AD-16 (R26): no name is stored with it, but that of the Carogotchi in the receipt', async () => {
    const { world, pet, phone } = await neighbours();
    await helped(await sendHelp(phone, pet.id));

    const { kid, other, familyA, familyB } = world;
    const people = [kid.display_name, other.display_name, familyA.name, familyB.name];
    const receipts = JSON.stringify(await rows('command_receipts'));
    for (const name of people) expect(receipts, name).not.toContain(name);
    const text = JSON.stringify([await facts(), await rows('daily_usage')]);
    for (const name of [...people, String(pet.name)]) expect(text, name).not.toContain(name);
  });

  it('AD-16 (R26): the log has the route and nothing else, whatever it answers', async () => {
    const { world, pet, phone } = await neighbours();
    const own = await seedBaby(world.kid.id);
    const commandId = newCommandId();
    const logs = captureConsole();

    await helped(await sendHelp(phone, pet.id, 'cheer', { commandId }));
    await sendHelp(phone, pet.id, 'cheer', { commandId });
    await sendHelp(phone, own.id, 'cheer', { commandId });
    await sendHelp(phone, 'nope', 'cheer', { commandId });
    await sendHelp(phone, pet.id, 'cheer', { commandId, memberId: world.tutor.id });
    await sendHelp(phone, pet.id, 'play' as 'cheer', { commandId });

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records).toHaveLength(6);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
      expect(String(record[LOG_KEYS.route])).toMatch(/^(POST )?\/api\/carogotchis\/:id\/help$/);
    }
    const text = logs.text();
    for (const secret of [
      pet.id,
      own.id,
      commandId,
      'cheer',
      'kind',
      String(pet.name),
      ...[world.kid, world.other, world.tutor].flatMap((one) => [one.id, one.display_name]),
      ...[world.familyA, world.familyB].flatMap((one) => [one.id, one.name]),
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });

  it('E06-REQ-36: helps on the same day add up, and each one has its fact and its receipt', async () => {
    const { world, pet, phone } = await neighbours();
    await update('carogotchis', pet.id, { wellbeing: 'sad', sad_since: NOW });
    const used = [];
    for (const kind of KINDS) {
      used.push((await helped(await sendHelp(phone, pet.id, kind))).interactions.help.used);
    }

    expect(used).toEqual([1, 2, 3]);
    expect(await usesOf(world.kid.id)).toEqual({ help: 3 });
    expect((await helpFacts()).map(({ payload }) => payload)).toEqual(
      KINDS.map((kind) => ({ kind })),
    );
    expect(await rows('command_receipts')).toHaveLength(3);
    // It was never sick, so nobody has healed it.
    expect(await factsOfType('carogotchi.recovered')).toEqual([]);
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ sick_help_count: 0 });
  });
});

describe('what a relative does never fills a meter (R127)', () => {
  /** One that is well, which three helps used to leave with every meter full. */
  async function helpedThrice() {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const pet = await seedAdult(other.id, stats(4000, 3000, 4000, 7000));
    const yesterday = clanDay(NOW - DAY);
    await seedStreak(other.id, { current: 4, best: 4, last_day: yesterday });
    const phone = await phoneOf('kid');
    for (const kind of KINDS) await helped(await sendHelp(phone, pet.id, kind));
    return { kid, other, pet, phone, phoneOf };
  }

  it.each(['feed', 'clean', 'play'] as const)(
    'D-E06-93: after the three helps of one relative, «%s» of its owner is accepted and moves the streak',
    async (action) => {
      const { other, pet, phoneOf } = await helpedThrice();

      await success(await takeCare(await phoneOf('other'), pet.id, action));

      expect((await rows('streaks')).find((row) => row.member_id === other.id)).toMatchObject({
        current: 5,
        last_day: clanDay(NOW),
      });
    },
  );

  it('D-E06-93: those three helps leave each meter with a segment to fill, and no fourth fits', async () => {
    const { pet, phone } = await helpedThrice();
    const { carogotchi, interactions } = await pageOf(phone, pet.id);
    expect(carogotchi).toMatchObject({
      stats: stats(5760, 5760, 5760, 7000),
      meters: stats(4, 4, 4, 5),
    });
    expect(interactions?.help.kinds).toEqual({
      feed: 'not_needed',
      clean: 'not_needed',
      cheer: 'not_needed',
    });
  });

  it('D-E06-93: nor does food given on top, which is refused and kept', async () => {
    const { kid, pet, phone, phoneOf } = await helpedThrice();
    await seedStack(kid.id, 'sopa', 1);

    await expectRefusal(() => sendGift(phone, pet.id, 'sopa'), 'not_needed');

    await success(await takeCare(await phoneOf('other'), pet.id, 'feed'));
  });
});
