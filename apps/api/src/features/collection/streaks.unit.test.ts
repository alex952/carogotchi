import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { overtaken, setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import type { Browser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  EMPTY,
  evolve,
  facts,
  forgetStreak,
  hatch,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  seedStreak,
  seedUsage,
  sendToRest,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { reactivateMember } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { streakOfCare, streakReactivation, streakShown } from './streaks';

// The days that count, the races for the row and what a retirement does to it. The acceptance tests
// are in `test/collection`.

beforeEach(resetDatabase);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const store = createD1Store(env.DB);

const eggs = async () =>
  (await rows('grants')).filter(({ kind, status }) => kind === 'egg' && status === 'pending');
const statusOf = async (response: Promise<Response>) => (await response).status;

/** The kid at an instant, on their phone, with a baby to feed: a new one each time, always hungry. */
async function kidAt(at: number = TEST_NOW) {
  const setting = await setUp();
  const { world, clock, phoneOf } = setting;
  const kid = world.kid.id;
  const advanceTo = (instant: number) => clock.advance(instant - clock.now());
  advanceTo(at);
  const baby = () => seedBaby(kid, { food: 3000, last_updated_at: clock.now() });
  return {
    ...setting,
    kid,
    advanceTo,
    baby,
    streak: async () => (await rows('streaks')).find(({ member_id: id }) => id === kid),
    /** One more care, at that instant. */
    async careAt(instant: number) {
      advanceTo(instant);
      const { id } = await baby();
      expect(await statusOf(takeCare(await phoneOf('kid'), id, 'feed'))).toBe(200);
    },
  };
}

/** The same phone, for a command that `before` overtakes. */
const slowed = (phone: Browser, before: () => Promise<unknown>) => overtaken(phone, before);

describe('the days that count', () => {
  it('fourteen in a row, and a cut: the row and its eggs', async () => {
    const { careAt, streak, kid } = await kidAt();
    // The seeded care of 15 January is the first day.
    for (let day = 1; day < 14; day += 1) await careAt(TEST_NOW + day * DAY);

    expect(await streak()).toEqual({
      member_id: kid,
      current: 14,
      best: 14,
      last_day: '2026-01-28',
      version: 14,
    });
    expect((await eggs()).map(({ grant_key: key }) => key).sort()).toEqual([
      `streak:${kid}:2026-01-17`,
      `streak:${kid}:2026-01-21`,
      `streak:${kid}:2026-01-28`,
    ]);

    await careAt(TEST_NOW + 15 * DAY);
    expect(await streak()).toMatchObject({ current: 1, best: 14, last_day: '2026-01-30' });
    await careAt(TEST_NOW + 16 * DAY);
    await careAt(TEST_NOW + 17 * DAY);
    expect(await streak()).toMatchObject({ current: 3, best: 14 });
    expect(await eggs()).toHaveLength(3);
  });

  it.each([
    [
      'the 28 of March of 23 hours',
      [Date.UTC(2027, 2, 27, 22, 30), Date.UTC(2027, 2, 27, 23, 30), Date.UTC(2027, 2, 28, 22, 30)],
      ['2027-03-27', '2027-03-28', '2027-03-29'],
      [1, 2, 3],
    ],
    [
      'the 31 of October of 25 hours',
      [Date.UTC(2027, 9, 30, 22, 30), Date.UTC(2027, 9, 31, 22, 30), Date.UTC(2027, 9, 31, 23, 30)],
      ['2027-10-31', '2027-10-31', '2027-11-01'],
      [1, 1, 2],
    ],
    [
      'the end of a February',
      [Date.UTC(2028, 1, 28, 12), Date.UTC(2028, 1, 29, 12), Date.UTC(2028, 2, 1, 12)],
      ['2028-02-28', '2028-02-29', '2028-03-01'],
      [1, 2, 3],
    ],
  ])('%s', async (_case, instants, days, counts) => {
    const { careAt, streak, kid } = await kidAt(instants[0]);
    await seedStreak(kid, { current: 0, last_day: null });
    for (const [index, instant] of instants.entries()) {
      await careAt(instant);
      expect(await streak()).toMatchObject({ current: counts[index], last_day: days[index] });
    }
  });

  it.each<[string, (id: string) => Promise<{ id: string }>]>([
    ['warm', (id) => seedCarogotchi(id)],
    ['feed', (id) => seedBaby(id, { food: 3000 })],
    ['clean', (id) => seedBaby(id, { hygiene: 3000 })],
    ['play', (id) => seedBaby(id, { happiness: 3000 })],
    ['sleep', (id) => seedBaby(id, { energy: 3000 })],
    ['heal', (id) => seedBaby(id, { ...EMPTY, wellbeing: 'sick' })],
  ])('%s counts, and the first one writes the row', async (action, seed) => {
    const { kid, phoneOf, streak } = await kidAt();
    const { id } = await seed(kid);
    await forgetStreak(kid);
    expect(await statusOf(takeCare(await phoneOf('kid'), id, action))).toBe(200);
    expect(await streak()).toEqual({
      member_id: kid,
      current: 1,
      best: 1,
      last_day: '2026-01-15',
      version: 1,
    });
  });

  it('waking up, hatching, growing and resting do not count, nor does a refused care', async () => {
    const { kid, phoneOf, streak } = await kidAt();
    const asleep = await seedBaby(kid, { asleep: 1, energy: 3000 });
    const ready = await seedReadyEgg(kid);
    const grown = await seedGrownBaby(kid);
    const adult = await seedAdult(kid);
    await forgetStreak(kid);
    const phone = await phoneOf('kid');
    expect(await statusOf(takeCare(phone, asleep.id, 'wake'))).toBe(200);
    expect(await statusOf(hatch(phone, ready.id))).toBe(200);
    expect(await statusOf(evolve(phone, grown.id))).toBe(200);
    expect(await statusOf(sendToRest(phone, adult.id))).toBe(200);
    expect(await statusOf(takeCare(phone, adult.id, 'feed'))).toBe(409);
    expect(await streak()).toBeUndefined();
  });

  it('a second care of the day, or one of an earlier day, asks for nothing in the batch', async () => {
    const { kid } = await kidAt();
    await seedStreak(kid, { current: 2, last_day: '2026-01-15' });
    const nothing = { guards: [], statements: [], givesEgg: false };
    expect(await streakOfCare(store, kid, TEST_NOW)).toEqual(nothing);
    expect(await streakOfCare(store, kid, TEST_NOW - DAY)).toEqual(nothing);
  });

  it('the best that decides is the one before the care', async () => {
    const { kid } = await kidAt();
    const givesEgg = async (current: number, best: number) => {
      await seedStreak(kid, { current, best, last_day: '2026-01-14' });
      return (await streakOfCare(store, kid, TEST_NOW)).givesEgg;
    };
    expect([
      await givesEgg(2, 2),
      await givesEgg(2, 3),
      await givesEgg(3, 3),
      await givesEgg(6, 9),
    ]).toEqual([true, false, false, true]);
  });

  it('a care refused by the limit of the day leaves it alone', async () => {
    const { kid, phoneOf, baby } = await kidAt();
    const { id } = await baby();
    await seedStreak(kid, { current: 2, last_day: '2026-01-14' });
    await seedUsage(kid, DAILY_MAX);
    const phone = await phoneOf('kid');
    const before = await snapshotExceptRenewal();
    expect(await statusOf(takeCare(phone, id, 'feed'))).toBe(409);
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('two cares at once', () => {
  it.each([
    ['with a row', true, { current: 3, best: 3, version: 2 }, 1],
    ['without one', false, { current: 1, best: 1, version: 1 }, 0],
  ])(
    'the first two of a day on two Carogotchis, %s: it counts once',
    async (_case, row, after, won) => {
      const { kid, phoneOf, baby, streak } = await kidAt();
      const [one, other] = [await baby(), await baby()];
      if (row) await seedStreak(kid, { current: 2, last_day: '2026-01-14' });
      else await forgetStreak(kid);
      const phone = await phoneOf('kid');
      const race = slowed(phone, async () => {
        expect(await statusOf(takeCare(phone, other.id, 'feed'))).toBe(200);
      });

      const late = await takeCare(race.phone, one.id, 'feed');

      expect(await late.json()).toMatchObject({ carogotchi: { version: 2 }, granted: [] });
      expect(race.guardedBatches()).toBe(2);
      expect(await streak()).toMatchObject({ ...after, last_day: '2026-01-15' });
      expect(await eggs()).toHaveLength(won);
      expect((await rows('daily_usage')).map(({ count }) => count)).toEqual([2]);
    },
  );

  it('ten on a day that gives an egg: one egg, and only one answer has it', async () => {
    const { kid, phoneOf, baby, streak } = await kidAt();
    const pets = await Promise.all(Array.from({ length: 10 }, baby));
    await seedStreak(kid, { current: 6, last_day: '2026-01-14' });
    const phone = await phoneOf('kid');

    const answers = await Promise.all(
      pets.map(async ({ id }) =>
        (await takeCare(phone, id, 'feed')).json<{ granted?: unknown[] }>(),
      ),
    );

    expect(answers.filter(({ granted }) => granted?.length)).toHaveLength(1);
    expect(await eggs()).toHaveLength(1);
    expect(await streak()).toMatchObject({ current: 7, version: 2 });
  });

  it('those of two days, saved the other way round: the earlier one leaves it alone', async () => {
    const { kid, phoneOf, baby, careAt, streak } = await kidAt();
    const { id } = await baby();
    await seedStreak(kid, { current: 2, last_day: '2026-01-14' });
    const today = await phoneOf('kid');
    const hooked = hookedStore({ before: () => careAt(TEST_NOW + DAY) });

    const late = takeCare(
      sameBrowser(today, { store: hooked.store, clock: new TestClock() }),
      id,
      'feed',
    );

    expect(await statusOf(late)).toBe(200);
    expect(await streak()).toMatchObject({
      current: 1,
      best: 2,
      last_day: '2026-01-16',
      version: 2,
    });
    expect(await eggs()).toEqual([]);
  });
});

describe('coming back from a retirement', () => {
  const retiredAt = Date.UTC(2027, 2, 27, 12);
  const back = Date.UTC(2027, 3, 1, 12);

  it.each([
    ['2027-03-27', '2027-04-01', [3, 4]],
    ['2027-03-26', '2027-03-31', [4, 5]],
    ['2027-03-20', '2027-03-25', [1, 2]],
  ])('the last care on %s moves to %s', async (lastDay, moved, next) => {
    const { kid, retire, reactivate, streak, advanceTo } = await kidAt(retiredAt);
    await seedStreak(kid, { current: 3, best: 5, last_day: lastDay });
    await retire();
    expect(await streak()).toMatchObject({ last_day: lastDay, version: 1 });

    advanceTo(back);
    await reactivate();
    expect(await streak()).toMatchObject({ current: 3, best: 5, last_day: moved, version: 2 });

    const counts: unknown[] = [];
    for (const day of [0, 1]) {
      for (const { sql, params } of (await streakOfCare(store, kid, back + day * DAY)).statements) {
        await env.DB.prepare(sql)
          .bind(...params)
          .run();
      }
      counts.push((await streak())?.current);
    }
    expect(counts).toEqual(next);
  });

  it.each([
    ['the same Clan day', '2026-01-15', TEST_NOW + HOUR],
    ['a clock behind', '2026-01-15', TEST_NOW - 3 * DAY],
    ['a row without a day', null, TEST_NOW + 3 * DAY],
  ])('%s: nothing', async (_case, lastDay, now) => {
    const { kid } = await kidAt();
    await seedStreak(kid, { current: 0, last_day: lastDay });
    expect(await streakReactivation(store, kid, { retiredAt: TEST_NOW, now })).toEqual({
      guards: [],
      statements: [],
    });
  });

  it('it counts Clan days and not hours, and without a row there is nothing', async () => {
    const { kid } = await kidAt();
    // Two hours over the midnight of the Clan.
    const away = {
      retiredAt: Date.UTC(2026, 0, 15, 22),
      now: Date.UTC(2026, 0, 16, 0),
    };
    expect(await streakReactivation(store, kid, away)).toEqual({ guards: [], statements: [] });
    await seedStreak(kid, { current: 1, last_day: '2026-01-15' });
    expect(await streakReactivation(store, kid, away)).toMatchObject({
      guards: [{ name: 'versionIs', table: 'streaks', id: kid, version: 1 }],
      statements: [{ params: ['2026-01-16', kid] }],
    });
  });

  it('a row that changes before the batch is read again', async () => {
    const { kid, retire, phoneOf, advanceTo, streak } = await kidAt(retiredAt);
    await seedStreak(kid, { current: 3, last_day: '2027-03-26' });
    await retire();
    advanceTo(back);
    const race = slowed(await phoneOf('admin'), () =>
      env.DB.prepare("UPDATE streaks SET last_day = '2027-03-27', version = version + 1").run(),
    );

    expect(await statusOf(reactivateMember(race.phone, kid))).toBe(200);

    expect(race.guardedBatches()).toBe(2);
    expect(await streak()).toMatchObject({ last_day: '2027-04-01', version: 3 });
  });
});

it('leaves no fact of its own', async () => {
  const { careAt } = await kidAt();
  await careAt(TEST_NOW + DAY);
  expect((await facts()).map((fact) => (fact as { type?: unknown }).type)).toEqual([
    'care.performed',
    'item.granted',
  ]);
});

describe('what the Carodex says of it', () => {
  // `TEST_NOW` is on 15 January.
  it.each([
    ['of today', { current: 2, last_day: '2026-01-15' }, { current: 2, nextEggAt: 3 }],
    ['of yesterday', { current: 3, last_day: '2026-01-14' }, { current: 3, nextEggAt: 7 }],
    ['broken', { current: 9, last_day: '2026-01-13' }, { current: 0, nextEggAt: 7 }],
    ['broken before its egg', { current: 2, last_day: '2026-01-13' }, { current: 0, nextEggAt: 3 }],
    [
      'that gave an egg today',
      { current: 7, last_day: '2026-01-15' },
      { current: 7, nextEggAt: 14 },
    ],
    [
      'short, after a longer one',
      { current: 1, best: 3, last_day: '2026-01-15' },
      { current: 1, nextEggAt: 7 },
    ],
    ['without a day', { current: 0, last_day: null }, { current: 0, nextEggAt: 3 }],
  ])('E05-REQ-59: one %s', async (_case, stored, shown) => {
    const { kid } = await kidAt();
    await seedStreak(kid, stored);
    expect(await streakShown(store, kid, TEST_NOW)).toEqual(shown);
  });

  it('E05-REQ-59: nobody who never cared has a row, and the day is that of the Clan', async () => {
    const { kid } = await kidAt();
    expect(await streakShown(store, kid, TEST_NOW)).toEqual({ current: 0, nextEggAt: 3 });

    await seedStreak(kid, { current: 1, last_day: '2026-01-15' });
    // Midnight in the Clan is at 23:00 UTC in January.
    const broken = Date.UTC(2026, 0, 16, 23);
    expect(await streakShown(store, kid, broken - 1)).toMatchObject({ current: 1 });
    expect(await streakShown(store, kid, broken)).toMatchObject({ current: 0 });
  });
});
