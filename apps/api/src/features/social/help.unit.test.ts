import { env } from 'cloudflare:workers';
import { care, limits } from '@caromagotchi/content/data';
import { type HelpKind, helpResponseSchema } from '@caromagotchi/contracts/interactions';
import { transitionId } from '@caromagotchi/rules/care';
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
import { retiredByAdmin } from '../../../test/support/retirement';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { AN_UNKNOWN_ID, withPass, withSession } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What a help saves, what it refuses and its races. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const TODAY = '2026-01-15';
const sick = { ...EMPTY, wellbeing: 'sick' } as const;
/** Every help fits. */
const hungry = { food: 3000, hygiene: 3000, happiness: 3000 } as const;

interface Sent {
  readonly kind?: HelpKind | 'play';
  readonly commandId?: string;
  readonly [other: string]: unknown;
}
const helpAs = (memberId: string, phone: Browser, id: string, sent: Sent = {}) =>
  phone.post(`/api/carogotchis/${id}/help`, {
    commandId: newCommandId(),
    memberId,
    kind: 'feed',
    ...sent,
  });

/** `ok`, or the code of the refusal with its reason or fields. */
async function outcome(response: Response): Promise<string> {
  const body = await response.clone().json<{
    error?: { code: string; details?: { reason?: string; fields?: string[] } };
  }>();
  if (response.status === 200) return 'ok';
  const { code, details } = body.error ?? {};
  return [code, details?.reason ?? details?.fields?.join()].filter(Boolean).join(' ');
}

/** The answer as it was sent, which must also be that of the contract. */
async function accepted(response: Response) {
  const text = await response.text();
  expect(response.status, text).toBe(200);
  const body = JSON.parse(text);
  helpResponseSchema.parse(body);
  return body as ReturnType<typeof helpResponseSchema.parse>;
}

const usage = async () =>
  (await rows('daily_usage'))
    .map((row) => [row.member_id, row.usage_type, row.clan_day, row.count].join(' '))
    .sort();
const helpsOf = async (memberId: string) =>
  (await rows('daily_usage')).find((row) => row.member_id === memberId && row.usage_type === 'help')
    ?.count;

/** The kid, their phone and somebody else of another Family. */
async function kidAndOther() {
  const setup = await setUp();
  const { kid, other } = setup.world;
  const phone = await setup.phoneOf('kid');
  const help = (id: string, sent?: Sent, from = phone) => helpAs(kid.id, from, id, sent);
  return { ...setup, kid, other, phone, help };
}

describe('a help', () => {
  it('R9 to R11, R22, R23: saves one batch, with what time had left and its facts in order', async () => {
    const { kid, other, world, phone } = await kidAndOther();
    const { familyA, familyB } = world;
    // It fell sick with nobody looking, so this help also saves what time has done.
    const lastSaved = TEST_NOW - 3360 * MINUTE;
    const pet = await seedBaby(other.id, { last_updated_at: lastSaved, version: 4 });
    await seedUsage(kid.id, 1, TEST_NOW, 'help');
    await seedUsage(kid.id, 1, TEST_NOW, 'gift');
    await seedUsage(kid.id, 2, TEST_NOW, 'emote');
    const batches: Batch[] = [];
    const real = createD1Store(env.DB);
    const store: Store = {
      ...real,
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };
    const watched = sameBrowser(phone, { store });
    const before = await snapshotExceptRenewal();

    const body = await accepted(await helpAs(kid.id, watched, pet.id, { kind: 'clean' }));

    const pending = [
      {
        type: 'carogotchi.became_sad',
        occurredAt: lastSaved + 1920 * MINUTE,
        stats: ['food', 'happiness'],
      },
      { type: 'carogotchi.became_sick', occurredAt: TEST_NOW },
    ] as const;
    expect(body).toStrictEqual({
      serverNow: TEST_NOW,
      carogotchi: {
        id: pet.id,
        ownerId: other.id,
        speciesId: pet.species_id,
        stage: 'baby',
        name: 'Brote',
        wellbeing: 'sick',
        asleep: false,
        stats: { food: 0, hygiene: 4800, happiness: 0, energy: 480 },
        meters: { food: 0, hygiene: 4, happiness: 0, energy: 1 },
        egg: null,
        hatchReady: false,
        evolveReady: false,
        resting: false,
        version: 5,
      },
      transitions: pending,
      interactions: {
        help: { used: 2, max: limits.help, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 1, max: limits.gift },
        emote: { used: 2, max: limits.emote },
        date: { used: 0, max: limits.date },
      },
    });
    const { carogotchis, daily_usage, activity, command_receipts, ...rest } =
      await snapshotExceptRenewal();
    const {
      carogotchis: _c,
      daily_usage: _d,
      activity: _a,
      command_receipts: _r,
      ...restBefore
    } = before;
    expect(rest).toEqual(restBefore);
    expect(carogotchis).toEqual([
      {
        ...pet,
        food: 0,
        hygiene: 4800,
        happiness: 0,
        energy: 480,
        wellbeing: 'sick',
        sad_since: null,
        growth_minutes: 1919,
        last_updated_at: TEST_NOW,
        sick_help_count: 1,
        version: 5,
      },
    ]);
    expect(daily_usage).toHaveLength(3);
    expect(await helpsOf(kid.id)).toBe(2);
    expect(command_receipts).toMatchObject([{ member_id: kid.id, status: 200 }]);
    expect(JSON.parse(String(command_receipts?.[0]?.response))).toEqual(body);
    expect(activity).toHaveLength(3);
    expect(batches.map(({ guards }) => guards)).toEqual([
      [
        { name: 'memberActive', memberId: kid.id },
        { name: 'memberActive', memberId: other.id },
        { name: 'versionIs', table: 'carogotchis', id: pet.id, version: 4 },
        {
          name: 'usageBelow',
          memberId: kid.id,
          usageType: 'help',
          clanDay: TODAY,
          max: limits.help,
        },
      ],
    ]);
    const common = {
      carogotchi_id: pet.id,
      other_carogotchi_id: null,
      owner_member_id: other.id,
      owner_family_id: familyB.id,
      origin: null,
      recorded_at: TEST_NOW,
    };
    const nobody = { actor_member_id: null, actor_family_id: null };
    const byKid = { actor_member_id: kid.id, actor_family_id: familyA.id };
    expect(await facts()).toEqual([
      {
        ...common,
        ...nobody,
        seq: 1,
        id: transitionId(pet.id, { ...pending[0], stats: [...pending[0].stats] }),
        type: 'carogotchi.became_sad',
        clan_day: '2026-01-14',
        occurred_at: pending[0].occurredAt,
        payload: { stats: ['food', 'happiness'] },
      },
      {
        ...common,
        ...nobody,
        seq: 2,
        id: transitionId(pet.id, pending[1]),
        type: 'carogotchi.became_sick',
        clan_day: TODAY,
        occurred_at: TEST_NOW,
        payload: {},
      },
      {
        ...common,
        ...byKid,
        seq: 3,
        id: expect.any(String),
        type: 'interaction.help',
        clan_day: TODAY,
        occurred_at: TEST_NOW,
        payload: { kind: 'clean' },
      },
    ]);
  });

  it('R5, R6, R24: whoever gives the third is the author of the recovery', async () => {
    const { kid, other, world, phoneOf, help } = await kidAndOther();
    const { tutor, familyA, familyB } = world;
    const pet = await seedAdult(other.id, {
      ...sick,
      sick_help_count: 1,
      // Its last command was dated later than these requests.
      last_updated_at: TEST_NOW + 5,
    });

    const second = await accepted(await help(pet.id, { kind: 'feed' }));
    expect(second.transitions).toEqual([]);
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ sick_help_count: 2, version: 2 });

    const third = await accepted(
      await helpAs(tutor.id, await phoneOf('tutor'), pet.id, { kind: 'clean' }),
    );

    expect(third.transitions).toStrictEqual([
      { type: 'carogotchi.recovered', occurredAt: TEST_NOW + 5, by: 'help' },
    ]);
    expect(third.carogotchi).toMatchObject({
      wellbeing: 'well',
      stats: { food: 2880, hygiene: 4320, happiness: 2880, energy: 2880 },
      version: 3,
    });
    expect(third.interactions.help).toEqual({
      used: 1,
      max: limits.help,
      kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' },
    });
    expect(await rowById('carogotchis', pet.id)).toMatchObject({
      wellbeing: 'well',
      sad_since: null,
      sick_help_count: 0,
      version: 3,
    });
    const mine = {
      owner_member_id: other.id,
      owner_family_id: familyB.id,
      carogotchi_id: pet.id,
      occurred_at: TEST_NOW + 5,
      recorded_at: TEST_NOW,
      clan_day: TODAY,
    };
    expect(await facts()).toMatchObject([
      { ...mine, type: 'interaction.help', actor_member_id: kid.id, payload: { kind: 'feed' } },
      { ...mine, type: 'interaction.help', actor_member_id: tutor.id, payload: { kind: 'clean' } },
      {
        ...mine,
        id: `carogotchi.recovered:${pet.id}:${TEST_NOW + 5}`,
        type: 'carogotchi.recovered',
        actor_member_id: tutor.id,
        actor_family_id: familyA.id,
        payload: { by: 'help' },
      },
    ]);
  });

  it('R11: `kinds` are those of the Carogotchi as it is left', async () => {
    const { other, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, { ...hungry, hygiene: 1441 });

    const { interactions } = await accepted(await help(id, { kind: 'clean' }));

    expect(interactions.help.kinds).toEqual({ feed: 'ok', clean: 'not_needed', cheer: 'ok' });
  });

  it('R7: its owner heals it, or only feeds it, and what is saved of the count', async () => {
    const { other, phoneOf } = await kidAndOther();
    const { id } = await seedBaby(other.id, { ...sick, sick_help_count: 2 });
    const phone = await phoneOf('other');
    const count = async () => (await rowById('carogotchis', id))?.sick_help_count;

    expect((await takeCare(phone, id, 'feed')).status).toBe(200);
    expect(await count()).toBe(2);
    expect((await takeCare(phone, id, 'heal')).status).toBe(200);
    expect(await count()).toBe(0);
    expect((await facts()).at(-1)).toMatchObject({
      type: 'carogotchi.recovered',
      actor_member_id: other.id,
      payload: { by: 'owner' },
    });
  });

  it('R26: the log has neither who, nor whose, nor what was sent', async () => {
    const { kid, other, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, { ...hungry, name: 'Secreto' });
    const commandId = newCommandId();
    const { text } = captureConsole();

    await accepted(await help(id, { commandId }));

    expect(text()).toContain('/api/carogotchis/:id/help');
    for (const secret of [id, 'Secreto', commandId, kid.id, other.id, other.display_name, 'feed']) {
      expect(text()).not.toContain(secret);
    }
  });
});

describe('what is refused', () => {
  it('R12, R13: one can help any other, whatever the role, while there is such a one', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id, sick);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id, sick);
    const strange = await seedBaby(world.tutor.id, { ...sick, species_id: 'desconocida' });
    const nothing = {
      gone: 'not_found',
      strange: 'not_found',
      unknown: 'not_found',
      notAnId: 'not_found',
    };

    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      const to = async (id: string) => outcome(await helpAs(world[who].id, phone, id));
      // Those of before have healed it.
      await update('carogotchis', home.id, { ...sick, sick_help_count: 0 });
      expect(
        {
          home: await to(home.id),
          resting: await to(resting.id),
          gone: await to(gone.id),
          strange: await to(strange.id),
          unknown: await to(AN_UNKNOWN_ID),
          notAnId: await to('no-uuid'),
        },
        who,
      ).toEqual(
        who === 'kid'
          ? { ...nothing, home: 'forbidden', resting: 'forbidden' }
          : { ...nothing, home: 'ok', resting: 'not_found' },
      );
    }
  });

  it('R12, R15: without a session, with a temporary PIN or with a body that is not valid', async () => {
    const { world, kid, other, help } = await kidAndOther();
    const { id } = await seedAdult(other.id, sick);
    const passOnly = newBrowser();
    await withPass(passOnly, world.familyA.id, world.codeA.id);
    const temporary = newBrowser();
    const newcomer = await seedMember(world.familyA.id, { name: 'Nueva', temporaryPin: true });
    await withSession(temporary, newcomer, world.codeA.id);
    const before = await snapshotExceptRenewal();

    expect(await outcome(await helpAs(kid.id, newBrowser(), id))).toBe('unauthenticated');
    expect(await outcome(await helpAs(kid.id, passOnly, id))).toBe('unauthenticated');
    expect(await outcome(await helpAs(newcomer.id, temporary, id))).toBe('forbidden');
    // The body goes before the session.
    expect(await outcome(await helpAs(kid.id, newBrowser(), id, { kind: 'play' }))).toBe(
      'validation_failed kind',
    );
    expect(await outcome(await help(id, { points: 9 }))).toBe('validation_failed points');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('R15 to R17: `memberId`, then the reason of the rules and then the limit; and saves nothing', async () => {
    const { kid, other, world, help } = await kidAndOther();
    await seedUsage(kid.id, limits.help, TEST_NOW, 'help');
    const full = await seedBaby(other.id, FULL);
    const egg = await seedCarogotchi(other.id);
    const asleep = await seedBaby(other.id, { ...sick, asleep: 1 });
    // It has something pending to save, and it would accept the help.
    const ill = await seedBaby(other.id, { last_updated_at: TEST_NOW - 4000 * MINUTE });
    const before = await snapshotExceptRenewal();

    for (const memberId of [other.id, world.tutor.id]) {
      expect(await outcome(await help(full.id, { memberId }))).toBe('forbidden');
    }
    expect(await outcome(await help(full.id))).toBe('state_changed not_needed');
    expect(await outcome(await help(egg.id))).toBe('state_changed egg');
    expect(await outcome(await help(asleep.id))).toBe('state_changed asleep');
    const spent = await help(ill.id);
    expect((await spent.clone().json<{ error: object }>()).error).not.toHaveProperty('details');
    expect(await outcome(spent)).toBe('daily_limit_reached');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('the limit of the day', () => {
  it('R18: three for each Member, of any kind and to anyone', async () => {
    const { kid, other, world, phoneOf, help } = await kidAndOther();
    const one = await seedBaby(other.id, hungry);
    const another = await seedAdult(world.tutor.id, hungry);
    const used = [];
    for (const [id, kind] of [
      [one.id, 'feed'],
      [another.id, 'clean'],
      [one.id, 'cheer'],
    ] as const) {
      used.push((await accepted(await help(id, { kind }))).interactions.help.used);
    }
    expect(used).toEqual([1, 2, 3]);

    expect(await outcome(await help(another.id, { kind: 'feed' }))).toBe('daily_limit_reached');
    expect(await helpsOf(kid.id)).toBe(3);
    // That of the others is theirs.
    const { admin } = world;
    expect(await outcome(await helpAs(admin.id, await phoneOf('admin'), another.id))).toBe('ok');
  });

  it('R19: changes at midnight in Madrid', async () => {
    const { kid, other, phone } = await kidAndOther();
    const { id } = await seedBaby(other.id, sick);
    await seedUsage(kid.id, limits.help, TEST_NOW, 'help');
    const at = async (instant: number) => {
      const clock = new TestClock();
      clock.advance(instant - TEST_NOW);
      return outcome(await helpAs(kid.id, sameBrowser(phone, { clock }), id));
    };

    const midnight = Date.UTC(2026, 0, 15, 23);
    expect(await at(midnight - 1)).toBe('daily_limit_reached');
    expect(await at(midnight)).toBe('ok');
    expect(await usage()).toEqual(
      [`${kid.id} help ${TODAY} 3`, `${kid.id} help 2026-01-16 1`].sort(),
    );
  });

  it('R21: neither looks at the 400 commands nor counts in them, wins nothing and adds no streak', async () => {
    const { kid, other, phone, help } = await kidAndOther();
    const theirs = await seedBaby(other.id, hungry);
    const own = await seedCarogotchi(kid.id);
    await env.DB.batch(
      ['streaks', 'grants'].map((table) => env.DB.prepare(`DELETE FROM ${table}`)),
    );
    await seedUsage(kid.id, DAILY_MAX);

    await accepted(await help(theirs.id));
    for (const table of ['streaks', 'grants', 'item_stacks']) expect(await rows(table)).toEqual([]);
    expect((await rows('activity')).map(({ type }) => type)).toEqual(['interaction.help']);

    expect(await outcome(await takeCare(phone, own.id))).toBe('daily_limit_reached');
    expect(await usage()).toEqual(
      [`${kid.id} command ${TODAY} ${DAILY_MAX}`, `${kid.id} help ${TODAY} 1`].sort(),
    );
  });
});

describe('twice, and at once', () => {
  it('R27: the same command gives the same answer, and another body is refused', async () => {
    const { kid, other, world, phone, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, sick);
    const another = await seedBaby(other.id, sick);
    const commandId = newCommandId();
    const first = await (await help(id, { commandId })).text();
    await accepted(await help(id, { kind: 'cheer' }));
    const before = await snapshotExceptRenewal();
    const clock = new TestClock();
    clock.advance(DAY);

    const later = await help(id, { commandId }, sameBrowser(phone, { clock }));
    expect(await later.text()).toBe(first);
    for (const sent of [{ kind: 'clean' }, { memberId: world.tutor.id }] as const) {
      expect(await outcome(await help(id, { commandId, ...sent }))).toBe(
        'validation_failed commandId',
      );
    }
    expect(await outcome(await help(another.id, { commandId }))).toBe(
      'validation_failed commandId',
    );

    expect(await snapshotExceptRenewal()).toEqual(before);
    expect(await helpsOf(kid.id)).toBe(2);
  });

  it('R33: the same command twice at once is done once', async () => {
    const { kid, other, phone, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, sick);
    const commandId = newCommandId();
    let first = '';
    const slow = overtaken(phone, async () => {
      first = await (await help(id, { commandId })).text();
    });

    expect(await (await help(id, { commandId }, slow.phone)).text()).toBe(first);

    expect(await helpsOf(kid.id)).toBe(1);
    expect(await rowById('carogotchis', id)).toMatchObject({ sick_help_count: 1, version: 2 });
  });

  it('R28: once it rests, the retry finds nothing', async () => {
    const { other, phoneOf, help } = await kidAndOther();
    const { id } = await seedAdult(other.id, hungry);
    await seedBaby(other.id);
    const commandId = newCommandId();
    await accepted(await help(id, { commandId }));
    expect((await sendToRest(await phoneOf('other'), id)).status).toBe(200);

    expect(await outcome(await help(id, { commandId }))).toBe('not_found');
  });

  it('R30, R34: two third helps at once: one heals, and the other is a normal one', async () => {
    const { kid, other, world, phone, phoneOf, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, { ...sick, sick_help_count: 2 });
    const tutor = await phoneOf('tutor');
    const slow = overtaken(phone, async () =>
      accepted(await helpAs(world.tutor.id, tutor, id, { kind: 'feed' })),
    );

    const body = await accepted(await help(id, { kind: 'feed' }, slow.phone));

    expect(body.transitions).toEqual([]);
    expect(body.carogotchi.stats).toEqual({
      food: 5760,
      hygiene: 2880,
      happiness: 2880,
      energy: 2880,
    });
    const recoveries = (await rows('activity')).filter(
      ({ type }) => type === 'carogotchi.recovered',
    );
    expect(recoveries).toMatchObject([{ actor_member_id: world.tutor.id }]);
    expect(await rowById('carogotchis', id)).toMatchObject({ sick_help_count: 0, version: 3 });
    expect([await helpsOf(kid.id), await helpsOf(world.tutor.id)]).toEqual([1, 1]);
  });

  it('R30: its owner feeds it meanwhile, and the help does not fit any more', async () => {
    const { kid, other, phone, phoneOf, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, { ...hungry, food: 5000 });
    const owner = await phoneOf('other');
    const slow = overtaken(phone, () => takeCare(owner, id, 'feed'));

    expect(await outcome(await help(id, {}, slow.phone))).toBe('state_changed not_needed');

    expect(await helpsOf(kid.id)).toBeUndefined();
  });

  it('R30: it changes between the permission and the read: it is judged again', async () => {
    const { other, phone, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, hungry);
    const { store } = hookedStore({
      read: () => update('carogotchis', id, { ...FULL, version: 2 }),
    });

    expect(await outcome(await help(id, {}, sameBrowser(phone, { store })))).toBe(
      'state_changed not_needed',
    );
  });

  it('R31: ten at once, each to another one, are three', async () => {
    const { kid, other, help } = await kidAndOther();
    const ids = await seedMany(other.id, 10, TEST_NOW, { stage: 'baby', ...hungry });

    const outcomes = await Promise.all(ids.map(async (id) => outcome(await help(id))));

    expect(outcomes.sort()).toEqual([
      ...Array(7).fill('daily_limit_reached'),
      ...Array(3).fill('ok'),
    ]);
    expect(await helpsOf(kid.id)).toBe(3);
    expect((await rows('carogotchis')).filter(({ version }) => version === 2)).toHaveLength(3);
    expect(await facts()).toHaveLength(3);
    expect(await rows('command_receipts')).toHaveLength(3);
  });

  it('R20: the last use is spent meanwhile, on another one', async () => {
    const { kid, other, phone, help } = await kidAndOther();
    const [one, another] = [await seedBaby(other.id, hungry), await seedBaby(other.id, hungry)];
    await seedUsage(kid.id, limits.help - 1, TEST_NOW, 'help');
    const slow = overtaken(phone, () => help(another.id));

    expect(await outcome(await help(one.id, {}, slow.phone))).toBe('daily_limit_reached');

    expect(await helpsOf(kid.id)).toBe(limits.help);
    expect(await rowById('carogotchis', one.id)).toMatchObject({ version: 1 });
  });

  it.each([
    ['R35: its owner', 'other', 'not_found'],
    ['R36: who helps', 'kid', 'unauthenticated'],
  ] as const)('%s is retired before the batch', async (_name, who, expected) => {
    const { other, world, phone, help } = await kidAndOther();
    const { id } = await seedAdult(other.id, sick);
    const slow = overtaken(phone, () => retiredByAdmin(world, world[who].id));

    expect(await outcome(await help(id, {}, slow.phone))).toBe(expected);

    expect(await usage()).toEqual([]);
    expect(await rows('command_receipts')).toEqual([]);
    expect((await rows('activity')).filter(({ type }) => type === 'interaction.help')).toEqual([]);
  });

  it.each([
    ['R35: its owner', 'other', 'not_found'],
    ['R36: who helps', 'kid', 'unauthenticated'],
  ] as const)(
    '%s, without a trace in the Carogotchi: only their guard stops it',
    async (_name, who, expected) => {
      const { other, world, phone, help } = await kidAndOther();
      const { id } = await seedAdult(other.id, sick);
      // As the last attempt of a retirement leaves it (D-E02-27).
      const slow = overtaken(phone, () =>
        update('members', world[who].id, { status: 'retired', pin_hmac: null, pin_salt: null }),
      );

      expect(await outcome(await help(id, {}, slow.phone))).toBe(expected);

      expect(await rowById('carogotchis', id)).toMatchObject({ version: 1, sick_help_count: 0 });
      expect(await usage()).toEqual([]);
    },
  );

  it('R37: it goes to rest before the batch', async () => {
    const { other, phone, phoneOf, help } = await kidAndOther();
    const { id } = await seedAdult(other.id, sick);
    await seedBaby(other.id);
    const owner = await phoneOf('other');
    const slow = overtaken(phone, () => sendToRest(owner, id));

    expect(await outcome(await help(id, {}, slow.phone))).toBe('not_found');

    expect(await rowById('carogotchis', id)).toMatchObject({ resting: 1, sick_help_count: 0 });
  });

  it('R29: after three attempts it is a conflict, which saves nothing and can be sent again', async () => {
    const { kid, other, phone, help } = await kidAndOther();
    const { id } = await seedBaby(other.id, sick);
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

    expect(await outcome(await help(id, { commandId }, slow.phone))).toBe('conflict');
    expect(slow.guardedBatches()).toBe(3);
    expect(await helpsOf(kid.id)).toBeUndefined();

    expect(await outcome(await help(id, { commandId }))).toBe('ok');
  });
});

it('the content heals with three helps, as many as a Member has each day', () => {
  expect([care.help.sickHelpsToRecover, limits.help]).toEqual([3, 3]);
});
