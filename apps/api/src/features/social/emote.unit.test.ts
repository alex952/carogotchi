import { env } from 'cloudflare:workers';
import { limits } from '@caromagotchi/content/data';
import { emoteIdSchema } from '@caromagotchi/contracts/interactions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { overtaken, setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { newBrowser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  FULL,
  facts,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { rowById, rows, snapshotExceptRenewal, update } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';
import { emoted, outcomeOf, sendEmote, told, usesOf } from '../../../test/support/social';
import { AN_UNKNOWN_ID } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What an Emote saves, what it refuses and its races. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const MINUTE = 60_000;
const EMOTES = emoteIdSchema.options;

async function sender() {
  const setup = await setUp();
  const { kid, other, tutor } = setup.world;
  return { ...setup, kid, other, tutor, phone: await setup.phoneOf('kid') };
}

describe('an Emote', () => {
  it('R71, R72, R88, R89: saves the use, the receipt and its fact, and nothing of the Carogotchi', async () => {
    const { kid, other, world, phone } = await sender();
    // It has fallen sick with nobody looking, and it stays pending.
    const pet = await seedBaby(other.id, { last_updated_at: TEST_NOW - 3360 * MINUTE });
    await seedUsage(kid.id, 1, TEST_NOW, 'help');
    const batches: Batch[] = [];
    const real = createD1Store(env.DB);
    const store: Store = {
      ...real,
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };
    const before = await snapshotExceptRenewal();

    const body = await emoted(await sendEmote(sameBrowser(phone, { store }), pet.id, 'corazon'));

    expect(body).toStrictEqual({
      serverNow: TEST_NOW,
      interactions: {
        // Of one that is sick: every help fits.
        help: { used: 1, max: limits.help, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 0, max: limits.gift },
        emote: { used: 1, max: limits.emote },
        date: { used: 0, max: limits.date },
      },
    });
    expect(batches.map(({ guards }) => guards)).toEqual([
      [
        { name: 'memberActive', memberId: kid.id },
        { name: 'memberActive', memberId: other.id },
        {
          name: 'usageBelow',
          memberId: kid.id,
          usageType: 'emote',
          clanDay: '2026-01-15',
          max: limits.emote,
        },
      ],
    ]);
    expect(
      batches[0]?.statements.map(({ sql }) => sql.match(/(?:INSERT INTO|UPDATE) \w+/)?.[0]),
    ).toEqual(['INSERT INTO daily_usage', 'INSERT INTO command_receipts']);
    const {
      daily_usage: _u,
      activity: _a,
      command_receipts: receipts,
      ...rest
    } = await snapshotExceptRenewal();
    const { daily_usage: _u2, activity: _a2, command_receipts: _r2, ...restBefore } = before;
    expect(rest).toEqual(restBefore);
    expect(JSON.parse(String(receipts?.[0]?.response))).toEqual(body);
    expect(await usesOf(kid.id)).toEqual({ help: 1, emote: 1 });
    expect(await facts()).toMatchObject([
      {
        type: 'interaction.emote',
        actor_member_id: kid.id,
        actor_family_id: world.familyA.id,
        owner_member_id: other.id,
        owner_family_id: world.familyB.id,
        carogotchi_id: pet.id,
        occurred_at: TEST_NOW,
        recorded_at: TEST_NOW,
        payload: { emoteId: 'corazon' },
      },
    ]);
  });

  it('R74, R89: also to an egg and to one that is asleep, never dated before what it has lived', async () => {
    const { other, phone } = await sender();
    const egg = await seedCarogotchi(other.id);
    const asleep = await seedAdult(other.id, { asleep: 1, last_updated_at: TEST_NOW + 5 });

    const { interactions } = await emoted(await sendEmote(phone, egg.id));
    expect(interactions.help.kinds).toEqual({ feed: 'egg', clean: 'egg', cheer: 'egg' });
    await emoted(await sendEmote(phone, asleep.id));

    expect(await facts()).toMatchObject([
      { occurred_at: TEST_NOW },
      { occurred_at: TEST_NOW + 5, recorded_at: TEST_NOW },
    ]);
  });

  it('R92: the log has neither who, nor whose, nor what was sent', async () => {
    const { kid, other, phone } = await sender();
    const { id } = await seedBaby(other.id);
    const commandId = newCommandId();
    const { text } = captureConsole();

    await emoted(await sendEmote(phone, id, 'te-echo-de-menos', { commandId }));

    expect(text()).toContain('/api/carogotchis/:id/emote');
    for (const secret of [id, commandId, kid.id, other.id, other.display_name, 'te-echo']) {
      expect(text()).not.toContain(secret);
    }
  });
});

describe('what is refused', () => {
  it('R74: to any other, whatever the role, while there is such a one', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id);
    const strange = await seedBaby(world.tutor.id, { species_id: 'desconocida' });
    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      const to = async (id: string) => outcomeOf(await sendEmote(phone, id));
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

  it('R76, R78 to R81: the profile goes before the limit, and the sixth of the day saves nothing', async () => {
    const { kid, other, tutor, phone } = await sender();
    const { id } = await seedBaby(other.id);
    const egg = await seedCarogotchi(tutor.id);
    await seedUsage(kid.id, DAILY_MAX);
    await seedUsage(kid.id, limits.gift, TEST_NOW, 'gift');
    const used = [];
    // Whichever they are, and whoever they are for.
    for (const [n, emoteId] of EMOTES.slice(0, limits.emote).entries()) {
      const { interactions } = await emoted(await sendEmote(phone, n % 2 ? id : egg.id, emoteId));
      used.push(interactions.emote.used);
    }
    expect(used).toEqual([1, 2, 3, 4, 5]);
    const before = await snapshotExceptRenewal();

    expect(await told(await sendEmote(phone, id, EMOTES[5]))).toMatchObject({
      status: 409,
      code: 'daily_limit_reached',
    });
    expect(await told(await sendEmote(phone, id))).not.toHaveProperty('details');
    for (const memberId of [other.id, tutor.id]) {
      expect(await outcomeOf(await sendEmote(phone, id, 'hola', { memberId }))).toBe('forbidden');
    }
    for (const text of ['Hola', 'te quiero', '', null]) {
      expect(
        await told(await sendEmote(newBrowser(), id, text, { memberId: kid.id })),
      ).toMatchObject({ code: 'validation_failed', details: { fields: ['emoteId'] } });
    }
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('R82: changes at midnight in Madrid', async () => {
    const { kid, other, phone } = await sender();
    const { id } = await seedBaby(other.id);
    await seedUsage(kid.id, limits.emote, TEST_NOW, 'emote');
    const at = async (instant: number) => {
      const clock = new TestClock();
      clock.advance(instant - TEST_NOW);
      return outcomeOf(await sendEmote(sameBrowser(phone, { clock }), id));
    };
    const midnight = Date.UTC(2026, 0, 15, 23);
    expect(await at(midnight - 1)).toBe('daily_limit_reached');
    expect(await at(midnight)).toBe('ok');
  });
});

describe('twice, and at once', () => {
  it('R93, R99: the same command is done once, and another body is refused', async () => {
    const { kid, other, tutor, phone } = await sender();
    const { id } = await seedBaby(other.id);
    const another = await seedBaby(other.id);
    const commandId = newCommandId();

    const answers = await Promise.all(
      Array.from({ length: 10 }, async () =>
        (await sendEmote(phone, id, 'risa', { commandId })).text(),
      ),
    );

    expect(new Set(answers).size).toBe(1);
    for (const sent of [
      sendEmote(phone, id, 'bien', { commandId }),
      sendEmote(phone, another.id, 'risa', { commandId }),
      sendEmote(phone, id, 'risa', { commandId, memberId: tutor.id }),
    ]) {
      expect(await told(await sent)).toMatchObject({
        code: 'validation_failed',
        details: { fields: ['commandId'] },
      });
    }
    expect(await usesOf(kid.id)).toEqual({ emote: 1 });
    expect(await rows('activity')).toHaveLength(1);
  });

  it('R104: ten at once are exactly five', async () => {
    const { kid, other, phone } = await sender();
    const { id } = await seedBaby(other.id);

    const outcomes = await Promise.all(
      Array.from({ length: 10 }, async () => outcomeOf(await sendEmote(phone, id))),
    );

    expect(outcomes.sort()).toEqual([
      ...Array(5).fill('daily_limit_reached'),
      ...Array(5).fill('ok'),
    ]);
    expect(await usesOf(kid.id)).toEqual({ emote: 5 });
    expect(await rows('activity')).toHaveLength(5);
    expect(await rows('command_receipts')).toHaveLength(5);
  });

  it.each([
    ['R105: its owner', 'other', 'not_found'],
    ['R106: who sends it', 'kid', 'unauthenticated'],
  ] as const)('%s is retired before the batch', async (_name, who, expected) => {
    const { world, other, phone } = await sender();
    const { id } = await seedAdult(other.id);
    const slow = overtaken(phone, () => retiredByAdmin(world, world[who].id));

    expect(await outcomeOf(await sendEmote(slow.phone, id))).toBe(expected);

    expect(await rows('daily_usage')).toEqual([]);
    expect(await rows('command_receipts')).toEqual([]);
    expect((await rows('activity')).filter(({ type }) => type === 'interaction.emote')).toEqual([]);
  });

  it('R107: it goes to rest before the batch, and gets it', async () => {
    const { kid, other, phone, phoneOf } = await sender();
    const { id } = await seedAdult(other.id);
    await seedBaby(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, async () =>
      expect((await sendToRest(owner, id)).status).toBe(200),
    );

    expect(await outcomeOf(await sendEmote(slow.phone, id))).toBe('ok');

    expect(slow.guardedBatches()).toBe(1);
    expect(await rowById('carogotchis', id)).toMatchObject({ resting: 1 });
    expect(await usesOf(kid.id)).toMatchObject({ emote: 1 });
  });

  it('R108: it hatches before the batch, and gets it', async () => {
    const { other, phone, phoneOf } = await sender();
    const { id } = await seedReadyEgg(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, async () => {
      const sent = { commandId: newCommandId(), name: 'Musgo' };
      expect((await owner.post(`/api/carogotchis/${id}/hatch`, sent)).status).toBe(200);
    });

    expect(await outcomeOf(await sendEmote(slow.phone, id))).toBe('ok');
    expect(slow.guardedBatches()).toBe(1);
  });

  it('R73: it changes between the permission and the read: it is looked at again', async () => {
    const { other, phone } = await sender();
    const { id } = await seedBaby(other.id, { food: 0, wellbeing: 'sick' });
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => update('carogotchis', id, { ...FULL, wellbeing: 'well', version: 2 }),
    );

    const { interactions } = await emoted(await sendEmote(slow.phone, id));

    expect(interactions.help.kinds.feed).toBe('not_needed');
  });

  it('R73: it goes to rest between the permission and the read: there is no such one', async () => {
    const { kid, other, phone, phoneOf } = await sender();
    const { id } = await seedAdult(other.id);
    await seedBaby(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => sendToRest(owner, id),
    );

    expect(await outcomeOf(await sendEmote(slow.phone, id))).toBe('not_found');

    expect(await usesOf(kid.id)).toEqual({});
  });
});
