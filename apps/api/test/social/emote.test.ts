/** `POST /api/carogotchis/{id}/emote`: what it answers and saves, and that it changes nothing (R71 to R73, R88 to R92). */
import { emoteIdSchema } from '@caromagotchi/contracts/interactions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kept, MINUTE, NOW, recorded, setUp, tableOf } from '../collection/setup';
import { refusing } from '../items/setup';
import { success } from '../support/adoption';
import {
  EMPTY,
  FULL,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { forgetItemGrants, seedStack } from '../support/items';
import { clanDay, guards, LOG_KEYS } from '../support/seams';
import {
  clanOf,
  emoted,
  emoteFacts,
  LIMITS,
  pageOf,
  pagePath,
  seedNeedy,
  seedSick,
  sendEmote,
} from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const EMOTES = emoteIdSchema.options;

async function neighbours(seed: Parameters<typeof seedSick>[1] = {}) {
  const context = await setUp();
  const pet = await seedSick(context.world.other.id, seed);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

describe('what it answers and saves', () => {
  it.each(EMOTES)(
    'E06-REQ-73, E06-REQ-76 (R71, R72, R88, R89): «%s», column by column',
    async (emoteId) => {
      const { world, pet, phone } = await neighbours();
      const { kid, other, familyA, familyB } = world;
      for (const { id } of [kid, other]) {
        await forgetStreak(id);
        await forgetItemGrants(id);
      }
      await forgetEvolveEgg(pet.id);
      await seedStack(kid.id, 'baya', 1);
      await seedUsage(kid.id, 1, NOW, 'help');
      await seedUsage(kid.id, 1, NOW, 'gift');
      const before = await kept();
      const commandId = newCommandId();

      const { body } = await success(await sendEmote(phone, pet.id, emoteId, { commandId }));

      // Nothing of the Carogotchi, and the uses of all three.
      expect(body).toStrictEqual({
        serverNow: NOW,
        interactions: {
          help: { used: 1, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
          gift: { used: 1, max: 1 },
          emote: { used: 1, max: 5 },
          date: { used: 0, max: 1 },
        },
      });
      const after = await kept();
      const [receipt, ...others] = after.receipts;
      expect(others).toEqual([]);
      expect(receipt).toMatchObject({
        member_id: kid.id,
        command_id: commandId,
        status: 200,
        created_at: NOW,
      });
      expect(JSON.parse(String(receipt?.response))).toStrictEqual(body);
      expect(after).toEqual({
        ...before,
        activity: [
          {
            seq: expect.any(Number),
            id: expect.stringMatching(UUID_V4),
            type: 'interaction.emote',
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
            payload: { emoteId },
          },
        ],
        receipts: [receipt],
        usage: expect.arrayContaining([
          ...before.usage,
          { member_id: kid.id, usage_type: 'emote', clan_day: clanDay(NOW), count: 1 },
        ]),
      });
      expect(after.usage).toHaveLength(before.usage.length + 1);
    },
  );

  it('E06-REQ-76 (R88): goes in one batch, with its guards and statements in order', async () => {
    const { world, pet, phone } = await neighbours({ version: 4 });
    const sent = recorded(phone);

    await emoted(await sendEmote(sent.phone, pet.id));

    expect(sent.batches).toHaveLength(1);
    const [batch] = sent.batches;
    // No `versionIs`: it reads nothing that it changes (race 16).
    expect(batch?.guards).toEqual([
      guards.memberActive(world.kid.id),
      guards.memberActive(world.other.id),
      guards.usageBelow(world.kid.id, clanDay(NOW), LIMITS.emote, 'emote'),
    ]);
    expect(batch?.statements.map(tableOf)).toEqual(['daily_usage', 'command_receipts']);
    expect(batch?.facts?.map(({ type }) => type)).toEqual(['interaction.emote']);
  });

  it('E06-REQ-76: if any part of the batch cannot be saved, nothing is', async () => {
    const { pet, phone } = await neighbours();
    const before = await kept();
    captureConsole();
    for (const table of ['activity', 'command_receipts', 'daily_usage']) {
      await refusing(table, async () => {
        expect((await sendEmote(phone, pet.id)).status).toBeGreaterThanOrEqual(400);
      });
      expect(await kept(), table).toEqual(before);
    }
  });

  it('E06-REQ-73 (R71): the uses of the day add up, and are what a visit reads next', async () => {
    const { pet, phone } = await neighbours({ food: 6000, asleep: 1 });

    for (const used of [1, 2, 3]) {
      const { interactions } = await emoted(await sendEmote(phone, pet.id));
      expect(interactions.emote).toEqual({ used, max: 5 });
      expect(interactions).toEqual((await pageOf(phone, pet.id)).interactions);
      expect(interactions.help.kinds.feed).toBe('asleep');
    }
  });

  it('E06-REQ-76 (R89): never happens before what was last saved of it', async () => {
    const ahead = NOW + 5 * MINUTE;
    const { pet, phone } = await neighbours({ last_updated_at: ahead });

    expect((await emoted(await sendEmote(phone, pet.id))).serverNow).toBe(NOW);

    expect(await emoteFacts()).toMatchObject([{ occurred_at: ahead, recorded_at: NOW }]);
  });
});

describe('whatever it is like, nothing of it changes', () => {
  const HOURS = NOW - 6000 * MINUTE;
  it.each<[string, (ownerId: string) => ReturnType<typeof seedCarogotchi>]>([
    ['a cold egg', (id) => seedCarogotchi(id)],
    ['an egg that is ready', (id) => seedReadyEgg(id)],
    ['one that sleeps', (id) => seedAdult(id, { asleep: 1, energy: 100 })],
    ['one that is sick, with helps', (id) => seedSick(id, { sick_help_count: 2 })],
    ['one that is sick and sleeps', (id) => seedSick(id, { asleep: 1 })],
    ['one that is sad', (id) => seedNeedy(id)],
    ['one with everything full', (id) => seedBaby(id, FULL)],
    [
      'one that has fallen sick, and nobody has saved it',
      (id) => seedBaby(id, { last_updated_at: HOURS }),
    ],
    [
      'one that has woken up since',
      (id) => seedAdult(id, { ...EMPTY, wellbeing: 'sick', asleep: 1, last_updated_at: HOURS }),
    ],
  ])('E06-REQ-73 (R72, R73, R80): %s', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seed(world.other.id);
    const phone = await phoneOf('kid');
    const seen = (await pageOf(phone, pet.id)).carogotchi;

    for (const emoteId of ['corazon', 'te-echo-de-menos']) {
      const { interactions } = await emoted(await sendEmote(phone, pet.id, emoteId));
      // What a help would get is of now too, and not of when it was last saved.
      expect(interactions).toEqual((await pageOf(phone, pet.id)).interactions);
    }

    expect(await rows('carogotchis')).toEqual([pet]);
    expect((await pageOf(phone, pet.id)).carogotchi).toEqual(seen);
    // Not even the transitions that time has left pending.
    expect((await facts()).map((fact) => [(fact as { type?: string }).type, fact.payload])).toEqual(
      [
        ['interaction.emote', { emoteId: 'corazon' }],
        ['interaction.emote', { emoteId: 'te-echo-de-menos' }],
      ],
    );
  });

  it('E06-REQ-73: of an egg, its uses too: no help fits one', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.other.id);

    const { interactions } = await emoted(await sendEmote(await phoneOf('kid'), egg.id));

    expect(interactions.help.kinds).toEqual({ feed: 'egg', clean: 'egg', cheer: 'egg' });
  });
});

describe('what is told of it (R91, R92)', () => {
  it('D-E06-82: its owner reads the same as before, and so does everybody else', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const PATHS = [
      '/api/carogotchis',
      '/api/items',
      '/api/carodex',
      '/api/me',
      pagePath(pet.id),
      `/api/members/${world.other.id}/carogotchis`,
    ];
    const phones = [await phoneOf('other'), await phoneOf('otherTutor')];
    const read = async () => {
      const found = [];
      for (const one of phones) {
        for (const path of PATHS) found.push((await success(await one.get(path))).body);
        found.push(await clanOf(one));
      }
      return found;
    };
    const before = await read();

    for (const emoteId of EMOTES.slice(0, 5)) {
      await emoted(await sendEmote(phone, pet.id, emoteId));
    }

    expect(await read()).toEqual(before);
  });

  it('INV-4, AD-16 (R92): it is kept in the Activity and in the receipt by its id, and no name is', async () => {
    const { world, pet, phone } = await neighbours();
    await emoted(await sendEmote(phone, pet.id, 'te-echo-de-menos'));

    const { kid, other, familyA, familyB } = world;
    const text = JSON.stringify([
      await facts(),
      await rows('daily_usage'),
      await rows('command_receipts'),
    ]);
    for (const name of [
      kid.display_name,
      other.display_name,
      familyA.name,
      familyB.name,
      String(pet.name),
      'Te echo de menos',
    ]) {
      expect(text, name).not.toContain(name);
    }
  });

  it('AD-16 (R92): the log has the route and nothing else, whatever it answers', async () => {
    const { world, pet, phone } = await neighbours();
    const own = await seedBaby(world.kid.id);
    const commandId = newCommandId();
    const logs = captureConsole();

    await emoted(await sendEmote(phone, pet.id, 'corazon', { commandId }));
    await sendEmote(phone, pet.id, 'corazon', { commandId });
    await sendEmote(phone, own.id, 'corazon', { commandId });
    await sendEmote(phone, 'nope', 'corazon', { commandId });
    await sendEmote(phone, pet.id, 'corazon', { commandId, memberId: world.tutor.id });
    await sendEmote(phone, pet.id, 'un texto cualquiera');

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records).toHaveLength(6);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
      expect(String(record[LOG_KEYS.route])).toMatch(/^(POST )?\/api\/carogotchis\/:id\/emote$/);
    }
    const text = logs.text();
    for (const secret of [
      pet.id,
      own.id,
      commandId,
      'corazon',
      'un texto cualquiera',
      'emoteId',
      String(pet.name),
      ...[world.kid, world.other, world.tutor].flatMap((one) => [one.id, one.display_name]),
      ...[world.familyA, world.familyB].flatMap((one) => [one.id, one.name]),
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });
});
