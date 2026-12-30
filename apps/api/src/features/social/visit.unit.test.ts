import { env } from 'cloudflare:workers';
import { limits } from '@caromagotchi/content/data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { type Browser, newBrowser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  facts,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedResting,
  seedUsage,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { rowById, rows, snapshotExceptRenewal, update } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { withPass, withSession } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What a visit saves and its races. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const HOUR = 3_600_000;
const TODAY = '2026-01-15';
const visitTo = (phone: Browser, id: string, body: unknown = {}) =>
  phone.post(`/api/carogotchis/${id}/visit`, body);
const usage = async () =>
  (await rows('daily_usage')).map((row) => [
    row.member_id,
    row.usage_type,
    row.clan_day,
    row.count,
  ]);

/** `ok` for the only answer of a visit that is accepted, or the code of the refusal. */
async function outcome(response: Response): Promise<string> {
  const body = await response.json<{ error?: { code: string } }>();
  if (response.status !== 200) return body.error?.code ?? String(response.status);
  expect(body).toStrictEqual({});
  return 'ok';
}

/** The same phone, for which `before` happens between the reads and the batch. */
const overtaken = (phone: Browser, before: () => Promise<unknown>, once = true) => {
  const { store, guardedBatches } = hookedStore({ before, once });
  return { phone: sameBrowser(phone, { store }), guardedBatches };
};

describe('a visit', () => {
  it('E06-REQ-14: saves its row, one use and one fact, and touches nothing else', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, familyA, familyB } = world;
    // Its last command was dated later than this request.
    const pet = await seedBaby(other.id, { last_updated_at: TEST_NOW + 5 });
    await seedUsage(kid.id, DAILY_MAX);
    const batches: Batch[] = [];
    const real = createD1Store(env.DB);
    const store: Store = {
      ...real,
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };
    const phone = sameBrowser(await phoneOf('kid'), { store });
    const before = await snapshotExceptRenewal();

    expect(await outcome(await visitTo(phone, pet.id))).toBe('ok');

    const { visits, daily_usage, activity, ...rest } = await snapshotExceptRenewal();
    const { visits: _v, daily_usage: _u, activity: _a, ...restBefore } = before;
    expect(rest).toEqual(restBefore);
    expect(visits).toEqual([
      {
        visitor_member_id: kid.id,
        carogotchi_id: pet.id,
        clan_day: TODAY,
        visited_at: TEST_NOW,
      },
    ]);
    expect(daily_usage).toHaveLength(2);
    expect(await usage()).toEqual([
      [kid.id, 'command', TODAY, DAILY_MAX],
      [kid.id, 'visit', TODAY, 1],
    ]);
    expect(activity).toHaveLength(1);
    expect(await facts()).toEqual([
      {
        seq: 1,
        id: expect.any(String),
        type: 'visit.made',
        actor_member_id: kid.id,
        actor_family_id: familyA.id,
        carogotchi_id: pet.id,
        other_carogotchi_id: null,
        owner_member_id: other.id,
        owner_family_id: familyB.id,
        origin: null,
        clan_day: TODAY,
        occurred_at: TEST_NOW + 5,
        recorded_at: TEST_NOW,
        payload: {},
      },
    ]);
    expect(batches.map(({ guards }) => guards)).toEqual([
      [
        { name: 'memberActive', memberId: kid.id },
        { name: 'memberActive', memberId: other.id },
        {
          name: 'usageBelow',
          memberId: kid.id,
          usageType: 'visit',
          clanDay: TODAY,
          max: limits.visit,
        },
      ],
    ]);
  });

  it('D-E06-19: leaves the 400 commands of the owner as they were, and they do not count it', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const theirs = await seedBaby(other.id);
    const own = await seedCarogotchi(kid.id);
    await seedUsage(kid.id, DAILY_MAX - 1);
    await seedUsage(kid.id, 3, TEST_NOW, 'help');
    const phone = await phoneOf('kid');

    expect(await outcome(await visitTo(phone, theirs.id))).toBe('ok');
    expect((await takeCare(phone, own.id)).status).toBe(200);
    const refusal = await takeCare(phone, own.id);

    expect(await refusal.json()).toMatchObject({ error: { code: 'daily_limit_reached' } });
    expect(await usage()).toEqual([
      [kid.id, 'command', TODAY, DAILY_MAX],
      [kid.id, 'help', TODAY, 3],
      [kid.id, 'visit', TODAY, 1],
    ]);
  });

  it('E06-REQ-15: is one for each Clan day of Madrid', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const phone = await phoneOf('kid');
    const at = async (instant: number) => {
      const clock = new TestClock();
      clock.advance(instant - TEST_NOW);
      expect(await outcome(await visitTo(sameBrowser(phone, { clock }), id))).toBe('ok');
      return (await rows('visits')).map(({ clan_day }) => clan_day);
    };

    const midnight = Date.UTC(2026, 0, 15, 23);
    expect(await at(midnight - 1)).toEqual([TODAY]);
    expect(await at(midnight)).toEqual([TODAY, '2026-01-16']);
    expect(await at(midnight + 2 * HOUR)).toHaveLength(2);
    expect(await facts()).toHaveLength(2);
    expect((await usage()).map(([, , , count]) => count)).toEqual([1, 1]);
  });

  it('E06-REQ-89: past 20 of a day saves nothing and says the same', async () => {
    const { world, phoneOf } = await setUp();
    const [one = '', another = ''] = await seedMany(world.other.id, 2, TEST_NOW);
    await seedUsage(world.kid.id, limits.visit - 1, TEST_NOW, 'visit');
    const phone = await phoneOf('kid');

    expect(await outcome(await visitTo(phone, one))).toBe('ok');
    const before = await snapshotExceptRenewal();
    expect(await outcome(await visitTo(phone, another))).toBe('ok');

    expect(await snapshotExceptRenewal()).toEqual(before);
    expect((await rows('visits')).map((row) => row.carogotchi_id)).toEqual([one]);
    expect(await usage()).toEqual([[world.kid.id, 'visit', TODAY, limits.visit]]);
  });

  it('AD-16: leaves neither its id nor a name in the log', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedBaby(world.other.id, { name: 'Secreto' });
    const phone = await phoneOf('kid');
    const { text } = captureConsole();

    await visitTo(phone, id);

    expect(text()).toContain('/api/carogotchis/:id/visit');
    for (const secret of [id, 'Secreto', world.kid.id, world.other.id, world.other.display_name]) {
      expect(text()).not.toContain(secret);
    }
  });
});

describe('who may visit', () => {
  it('E06-REQ-13, 16: any other, whatever the role, while there is such a one', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id);
    const own = { home: 'forbidden', resting: 'forbidden', gone: 'not_found' };
    const ofAnother = { home: 'ok', resting: 'not_found', gone: 'not_found' };

    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      expect(
        {
          home: await outcome(await visitTo(phone, home.id)),
          resting: await outcome(await visitTo(phone, resting.id)),
          gone: await outcome(await visitTo(phone, gone.id)),
        },
        who,
      ).toEqual(who === 'kid' ? own : ofAnother);
    }
    expect(await rows('visits')).toHaveLength(4);
  });

  it('E06-REQ-11, 12: neither a pass alone nor a temporary PIN reaches any of the three', async () => {
    const { world } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const passOnly = newBrowser();
    await withPass(passOnly, world.familyA.id, world.codeA.id);
    const temporary = newBrowser();
    const newcomer = await seedMember(world.familyA.id, { name: 'Nueva', temporaryPin: true });
    await withSession(temporary, newcomer, world.codeA.id);
    const before = await snapshotExceptRenewal();

    for (const [phone, code] of [
      [newBrowser(), 'unauthenticated'],
      [passOnly, 'unauthenticated'],
      [temporary, 'forbidden'],
    ] as const) {
      for (const response of [
        await phone.get('/api/clan'),
        await phone.get(`/api/carogotchis/${id}`),
        await visitTo(phone, id),
      ]) {
        const text = await response.text();
        expect(JSON.parse(text)).toMatchObject({ error: { code } });
        expect(text).not.toContain(world.other.display_name);
      }
    }
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('the races', () => {
  it('E06-REQ-15: the same visit twice at once is written down once', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const phone = await phoneOf('kid');
    const slow = overtaken(phone, () => visitTo(phone, id));

    expect(await outcome(await visitTo(slow.phone, id))).toBe('ok');

    // The second attempt finds the row and saves nothing.
    expect(slow.guardedBatches()).toBe(1);
    expect(await rows('visits')).toHaveLength(1);
    expect(await usage()).toEqual([[world.kid.id, 'visit', TODAY, 1]]);
    expect(await facts()).toHaveLength(1);
  });

  it('E06-REQ-89: with 19 written down, visits 20 and 21 at once leave 20', async () => {
    const { world, phoneOf } = await setUp();
    const [one = '', another = ''] = await seedMany(world.other.id, 2, TEST_NOW);
    await seedUsage(world.kid.id, limits.visit - 1, TEST_NOW, 'visit');
    const phone = await phoneOf('kid');
    const slow = overtaken(phone, () => visitTo(phone, one));

    expect(await outcome(await visitTo(slow.phone, another))).toBe('ok');

    expect((await rows('visits')).map((row) => row.carogotchi_id)).toEqual([one]);
    expect(await usage()).toEqual([[world.kid.id, 'visit', TODAY, limits.visit]]);
    expect(await facts()).toHaveLength(1);
  });

  it('E06-REQ-89: 30 visits at once never pass the limit', async () => {
    const { world, phoneOf } = await setUp();
    const ids = await seedMany(world.other.id, 30, TEST_NOW);
    await seedUsage(world.kid.id, limits.visit - 5, TEST_NOW, 'visit');
    const phone = await phoneOf('kid');

    const outcomes = await Promise.all(ids.map(async (id) => outcome(await visitTo(phone, id))));

    expect(new Set(outcomes)).toEqual(new Set(['ok']));
    expect(await rows('visits')).toHaveLength(5);
    expect(await facts()).toHaveLength(5);
    expect(await usage()).toEqual([[world.kid.id, 'visit', TODAY, limits.visit]]);
  });

  it.each([
    ['owner', 'other', 'not_found'],
    ['visitor', 'kid', 'unauthenticated'],
  ] as const)('E06-REQ-13: the %s is retired before the batch', async (_who, member, expected) => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const slow = overtaken(await phoneOf('kid'), () => retiredByAdmin(world, world[member].id));

    expect(await outcome(await visitTo(slow.phone, id))).toBe(expected);

    expect(await rows('visits')).toEqual([]);
    expect(await usage()).toEqual([]);
    expect((await rows('activity')).filter(({ type }) => type === 'visit.made')).toEqual([]);
  });

  it('the owner is retired without a trace in the Carogotchi: only their guard stops it', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    // As the last attempt of a retirement leaves it (D-E02-27).
    const slow = overtaken(await phoneOf('kid'), () =>
      update('members', world.other.id, { status: 'retired', pin_hmac: null, pin_salt: null }),
    );

    expect(await outcome(await visitTo(slow.phone, id))).toBe('not_found');

    expect((await rowById('carogotchis', id))?.version).toBe(1);
    expect(await rows('visits')).toEqual([]);
  });

  it('it goes to rest: before the batch the visit counts, and before the read there is no such one', async () => {
    const { world, phoneOf } = await setUp();
    const [one, another] = [await seedAdult(world.other.id), await seedAdult(world.other.id)];
    const phone = await phoneOf('kid');
    const rests = (id: string) => () =>
      update('carogotchis', id, { resting: 1, rested_at: TEST_NOW, version: 2 });
    const slow = overtaken(phone, rests(one.id));
    const { store } = hookedStore({ read: rests(another.id) });

    expect(await outcome(await visitTo(slow.phone, one.id))).toBe('ok');
    expect(await outcome(await visitTo(sameBrowser(phone, { store }), another.id))).toBe(
      'not_found',
    );

    expect((await rows('visits')).map((row) => row.carogotchi_id)).toEqual([one.id]);
  });

  it('its owner takes care of it before the read: the attempt starts again and counts', async () => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const { store } = hookedStore({
      read: () => update('carogotchis', id, { version: 2, last_updated_at: TEST_NOW + 9 }),
    });

    expect(await outcome(await visitTo(sameBrowser(await phoneOf('kid'), { store }), id))).toBe(
      'ok',
    );

    expect(await facts()).toMatchObject([{ occurred_at: TEST_NOW + 9 }]);
  });
});
