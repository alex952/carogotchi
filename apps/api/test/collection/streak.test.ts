/** The streak of care: which commands count, on which Clan day, and the eggs of its days (AD-72). */
import { items } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { adopted, factTypes, hatched, listed, stored, success } from '../support/adoption';
import { ACTIONS } from '../support/care';
import {
  adopt,
  bringHome,
  claimEgg,
  DAILY_MAX,
  evolve,
  facts,
  forgetEvolveEgg,
  forgetStreak,
  hatch,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
  seedStreak,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { type Row, rows, update } from '../support/inspect';
import { seedStack, takeCareWith } from '../support/items';
import { clanDay } from '../support/seams';
import {
  carer,
  DAY,
  eggKeys,
  eggSpecies,
  eggsOf,
  expectRefusal,
  kept,
  MINUTE,
  NOW,
  recorded,
  seedDaysInARow,
  setUp,
  streakOf,
  tableOf,
} from './setup';

beforeEach(resetDatabase);

const TODAY = clanDay(NOW);
const [YESTERDAY, TOMORROW] = [clanDay(NOW - DAY), clanDay(NOW + DAY)];

/** `current`, `best` and `last_day` of a Member. */
const figures = async (memberId: string) => {
  const row = await streakOf(memberId);
  return row && [row.current, row.best, row.last_day];
};

describe('the table (E05-REQ-33)', () => {
  const all = async (sql: string) => (await testEnv.DB.prepare(sql).all<Row>()).results;

  it('E05-REQ-33: has one row for each Member, and it is STRICT', async () => {
    const columns = await all(
      'SELECT name, type, "notnull", pk FROM pragma_table_info(\'streaks\')',
    );

    expect(columns).toEqual([
      { name: 'member_id', type: 'TEXT', notnull: 1, pk: 1 },
      { name: 'current', type: 'INTEGER', notnull: 1, pk: 0 },
      { name: 'best', type: 'INTEGER', notnull: 1, pk: 0 },
      { name: 'last_day', type: 'TEXT', notnull: 0, pk: 0 },
      { name: 'version', type: 'INTEGER', notnull: 1, pk: 0 },
    ]);
    expect(await all("SELECT strict FROM pragma_table_list('streaks')")).toEqual([{ strict: 1 }]);
  });

  it.each([
    ['a negative `current`', { current: -1, best: 0 }],
    ['a negative `best`', { current: 0, best: -1 }],
  ])('E05-REQ-33: refuses %s', async (_, values) => {
    const { world } = await setUp();

    await expect(seedStreak(world.kid.id, { ...values, last_day: TODAY })).rejects.toThrow(/CHECK/);
  });
});

describe('day after day', () => {
  it('E05-REQ-34, E05-REQ-37, E05-REQ-51: a care on each of 14 days gives eggs on the 3rd, 7th and 14th', async () => {
    const { kid, pet, goTo } = await carer({ itemsWon: false });
    const expected: unknown[] = [];
    for (let day = 1; day <= 14; day += 1) {
      const now = NOW + (day - 1) * DAY;
      const phone = await goTo(now);
      // The item of each day is drawn before its egg.
      phone.app.seed.value = day * 7919;

      const { body } = await success(await takeCare(phone, pet.id, 'feed'));

      const granted = body.granted as { kind: string; speciesId?: string }[];
      expect(await streakOf(kid.id), `day ${day}`).toEqual({
        member_id: kid.id,
        current: day,
        best: day,
        last_day: clanDay(now),
        version: day,
      });
      if ([3, 7, 14].includes(day)) {
        const speciesId = eggSpecies(day * 7919, 1);
        expect(granted, `day ${day}`).toMatchObject([
          { kind: 'item' },
          { kind: 'egg', speciesId, reason: 'streak' },
        ]);
        expected.push({
          grant_key: `streak:${kid.id}:${clanDay(now)}`,
          content_id: speciesId,
          clan_day: clanDay(now),
          created_at: now,
          status: 'pending',
        });
      } else {
        expect(
          granted.map(({ kind }) => kind),
          `day ${day}`,
        ).toEqual(['item']);
      }
    }
    expect(await eggsOf(kid.id)).toMatchObject(expected);
    expect(await eggsOf(kid.id)).toHaveLength(3);
  });

  it('E05-REQ-37, E05-REQ-51, E05-REQ-53 (D-E05-02): a cut starts at 1, and the 3rd day gives no second egg', async () => {
    const { kid, pet, goTo } = await carer();
    const found: unknown[] = [];
    // Three days, one without any and seven more.
    for (const day of [1, 2, 3, 5, 6, 7, 8, 9, 10, 11]) {
      const phone = await goTo(NOW + (day - 1) * DAY);
      await success(await takeCare(phone, pet.id, 'feed'));
      const row = await streakOf(kid.id);
      found.push([day, row?.current, row?.best]);
    }

    expect(found).toEqual([
      [1, 1, 1],
      [2, 2, 2],
      [3, 3, 3],
      [5, 1, 3],
      [6, 2, 3],
      [7, 3, 3],
      [8, 4, 4],
      [9, 5, 5],
      [10, 6, 6],
      [11, 7, 7],
    ]);
    expect(await eggKeys(kid.id)).toEqual(
      [3, 11].map((day) => `streak:${kid.id}:${clanDay(NOW + (day - 1) * DAY)}`),
    );
  });

  it.each([
    [2, 2, true],
    [2, 3, false],
    [2, 9, false],
    [3, 3, false],
    [5, 5, false],
    [6, 6, true],
    [6, 40, true],
    [7, 7, false],
    [13, 13, true],
    [20, 20, true],
    [27, 30, true],
  ])(
    'E05-REQ-37: after %i days in a row, with a best of %i, one more gives an egg: %s',
    async (days, best, gives) => {
      const { kid, pet, phoneOf } = await carer();
      await seedDaysInARow(kid.id, days, NOW, best);

      await success(await takeCare(await phoneOf('kid'), pet.id, 'feed'));

      expect(await figures(kid.id)).toEqual([days + 1, Math.max(best, days + 1), TODAY]);
      expect(await eggKeys(kid.id)).toEqual(gives ? [`streak:${kid.id}:${TODAY}`] : []);
    },
  );
});

describe('once a day', () => {
  it('E05-REQ-35: a second care of the day, of any of theirs, adds nothing to the batch', async () => {
    const { kid, pet, phoneOf } = await carer();
    const other = await seedAdult(kid.id, { food: 2000 });
    await seedDaysInARow(kid.id, 2, NOW);
    const { phone, batches } = recorded(await phoneOf('kid'));
    await success(await takeCare(phone, pet.id, 'feed'));
    const [streak, eggs] = [await streakOf(kid.id), await eggsOf(kid.id)];
    expect([streak?.current, eggs.length]).toEqual([3, 1]);

    for (const [id, action] of [
      [pet.id, 'clean'],
      [other.id, 'feed'],
    ] as const) {
      const { body } = await success(await takeCare(phone, id, action));
      expect(body.granted).toEqual([]);
    }

    expect(await streakOf(kid.id)).toEqual(streak);
    expect(await eggsOf(kid.id)).toEqual(eggs);
    for (const batch of batches.slice(1)) {
      expect(batch.guards.map(({ name }) => name)).toEqual([
        'memberActive',
        'versionIs',
        'usageBelow',
      ]);
      expect(batch.statements.map(tableOf)).toEqual([
        'carogotchis',
        'daily_usage',
        'command_receipts',
      ]);
    }
  });

  it('E05-REQ-35: a care on a day before the last one is applied and leaves the streak alone', async () => {
    const { kid, pet, phoneOf } = await carer();
    // One device was a day ahead.
    const ahead = await seedStreak(kid.id, { current: 6, last_day: TOMORROW });

    const { body } = await success(await takeCare(await phoneOf('kid'), pet.id, 'feed'));

    expect(body.granted).toEqual([]);
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await streakOf(kid.id)).toEqual(ahead);
    expect(await eggsOf(kid.id)).toEqual([]);
  });

  it('E05-REQ-34: it is one streak for each Member, whichever they care for', async () => {
    const { kid, pet, goTo, world, phoneOf, refresh } = await carer();
    const second = await seedBaby(kid.id);
    const hers = await seedAdult(world.other.id, { food: 2000 });
    await forgetStreak(kid.id);
    await seedStreak(world.other.id, { current: 4, last_day: YESTERDAY });
    const third = await seedAdult(kid.id);
    await forgetStreak(kid.id);

    for (const [day, { id }] of [pet, second, third].entries()) {
      const phone = await goTo(NOW + day * DAY);
      await refresh(id);
      await success(await takeCare(phone, id, 'feed'));
      if (day === 0) await success(await takeCare(await phoneOf('other'), hers.id, 'feed'));
    }

    expect(await figures(kid.id)).toEqual([3, 3, clanDay(NOW + 2 * DAY)]);
    expect(await figures(world.other.id)).toEqual([5, 5, TODAY]);
    expect(await eggsOf(kid.id)).toHaveLength(1);
    expect(await eggsOf(world.other.id)).toEqual([]);
  });
});

describe('what counts', () => {
  const COUNTED = ACTIONS.filter(([action]) => action !== 'wake');

  it.each(COUNTED)('E05-REQ-34: «%s» counts as the care of the day', async (action, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id, seed);
    await seedStreak(world.kid.id, { current: 1, last_day: YESTERDAY });

    await success(await takeCare(await phoneOf('kid'), pet.id, action));

    expect(await figures(world.kid.id)).toEqual([2, 2, TODAY]);
  });

  it('E05-REQ-34: so does «warm» of an egg', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedCarogotchi(world.kid.id);
    await seedStreak(world.kid.id, { current: 2, last_day: YESTERDAY });

    const { body } = await success(await takeCare(await phoneOf('kid'), egg.id, 'warm'));

    expect(await figures(world.kid.id)).toEqual([3, 3, TODAY]);
    expect(body.granted).toMatchObject([{ kind: 'egg', reason: 'streak' }]);
  });

  it('E05-REQ-34: and one that spends an item', async () => {
    const { kid, pet, phoneOf } = await carer();
    const food = String(items.find(({ kind }) => kind === 'food')?.id);
    await seedStack(kid.id, food, 1);

    await success(await takeCareWith(await phoneOf('kid'), pet.id, 'feed', food));

    expect(await figures(kid.id)).toEqual([1, 1, TODAY]);
  });

  it('E05-REQ-34: waking it up does not', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id, { asleep: 1 });
    const before = await seedStreak(world.kid.id, { current: 2, last_day: YESTERDAY });

    const { body } = await success(await takeCare(await phoneOf('kid'), pet.id, 'wake'));

    expect(body.granted).toEqual([]);
    expect(await streakOf(world.kid.id)).toEqual(before);
    expect(await eggsOf(world.kid.id)).toEqual([]);
  });

  it('E05-REQ-34, E05-REQ-81: neither do adopting, hatching, growing, naming, resting, coming home and claiming', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const phone = await phoneOf('kid');
    const [resting, adult, grown, ready] = [
      await seedResting(kid.id),
      await seedAdult(kid.id),
      await seedGrownBaby(kid.id),
      await seedReadyEgg(kid.id),
    ];
    const egg = await seedPendingEgg(kid.id);
    await forgetStreak(kid.id);

    await success(await hatch(phone, ready.id));
    await success(await evolve(phone, grown.id));
    await success(await renamePet(phone, adult.id, 'Musgo'));
    await success(await sendToRest(phone, adult.id));
    await success(await sendToRest(phone, grown.id));
    await success(await bringHome(phone, resting.id));
    await success(await claimEgg(phone, egg.id), 201);
    await adopted(await adopt(phone));

    expect(await rows('streaks')).toEqual([]);
  });

  it('E05-REQ-34: nor a care that is refused, by the rules or by the limit of the day', async () => {
    const { kid, pet, phoneOf } = await carer();
    const full = await seedAdult(kid.id);
    await seedDaysInARow(kid.id, 2, NOW);
    const phone = await phoneOf('kid');

    await expectRefusal(() => takeCare(phone, full.id, 'feed'), 'not_needed');
    await seedUsage(kid.id, DAILY_MAX);
    const before = await kept();
    await expectEnvelope(await takeCare(phone, pet.id, 'feed'), 409, 'daily_limit_reached');

    expect(await kept()).toEqual(before);
    expect(await figures(kid.id)).toEqual([2, 2, YESTERDAY]);
  });
});

describe('the Clan day of the request', () => {
  it.each([
    [
      'the 23 hours of 28 March',
      [
        ['2027-03-27T22:30Z', 1, '2027-03-27'],
        ['2027-03-27T23:30Z', 2, '2027-03-28'],
        ['2027-03-28T22:30Z', 3, '2027-03-29'],
      ],
    ],
    [
      'the 25 hours of 31 October',
      [
        ['2027-10-30T22:30Z', 1, '2027-10-31'],
        ['2027-10-31T22:30Z', 1, '2027-10-31'],
        ['2027-10-31T23:30Z', 2, '2027-11-01'],
      ],
    ],
    [
      'the end of a month and of a year',
      [
        ['2026-12-31T22:59Z', 1, '2026-12-31'],
        ['2026-12-31T23:00Z', 2, '2027-01-01'],
        ['2027-01-02T22:59Z', 3, '2027-01-02'],
      ],
    ],
    [
      'the 29th of February',
      [
        ['2028-02-28T12:00Z', 1, '2028-02-28'],
        ['2028-02-29T12:00Z', 2, '2028-02-29'],
        ['2028-03-01T12:00Z', 3, '2028-03-01'],
      ],
    ],
    // 47 hours apart: a whole day of the Clan has gone by.
    [
      'almost two days',
      [
        ['2027-03-10T22:30Z', 1, '2027-03-10'],
        ['2027-03-12T21:30Z', 1, '2027-03-12'],
      ],
    ],
    // And 47 and a half without one.
    [
      'the first and the last moment of two days in a row',
      [
        ['2027-03-09T23:00Z', 1, '2027-03-10'],
        ['2027-03-11T22:59Z', 2, '2027-03-11'],
      ],
    ],
  ] as const)('E05-REQ-34, E05-REQ-36, E05-REQ-50: over %s', async (_, cares) => {
    const { kid, pet, goTo } = await carer();
    for (const [instant, current, day] of cares) {
      const phone = await goTo(Date.parse(instant.replace('Z', ':00Z')));

      await success(await takeCare(phone, pet.id, 'feed'));

      expect(
        (await figures(kid.id))?.filter((__, index) => index !== 1),
        instant,
      ).toEqual([current, day]);
    }
  });

  it('E05-REQ-34: is that of `now`, also when the Carogotchi has lived until the next one', async () => {
    const { kid, pet, phoneOf } = await carer();
    await update('carogotchis', pet.id, { last_updated_at: NOW + DAY });

    await success(await takeCare(await phoneOf('kid'), pet.id, 'feed'));

    expect(await figures(kid.id)).toEqual([1, 1, TODAY]);
  });
});

describe('before the first care (E05-REQ-81)', () => {
  it('E05-REQ-81: nobody has a row, reading the list makes none, and the first care starts at 1', async () => {
    const { kid, pet, phoneOf } = await carer();
    const phone = await phoneOf('kid');
    expect((await listed(phone)).pendingEggs).toEqual([]);
    expect(await rows('streaks')).toEqual([]);

    const { body } = await success(await takeCare(phone, pet.id, 'feed'));

    expect(body.granted).toEqual([]);
    expect(await rows('streaks')).toEqual([
      { member_id: kid.id, current: 1, best: 1, last_day: TODAY, version: 1 },
    ]);
  });

  it('E05-REQ-81: an adult and the days of care of before give no egg', async () => {
    const { kid, pet, goTo } = await carer();
    // As if it had grown before the deploy, with a care on each of three days.
    await forgetEvolveEgg(pet.id);
    for (const day of [-3, -2, -1]) await seedUsage(kid.id, 5, NOW + day * DAY);

    for (const day of [0, 1]) {
      const { body } = await success(await takeCare(await goTo(NOW + day * DAY), pet.id, 'feed'));
      expect(body.granted).toEqual([]);
    }

    expect(await eggsOf(kid.id)).toEqual([]);
    expect(await figures(kid.id)).toEqual([2, 2, TOMORROW]);
  });

  it('E05-REQ-34: a row without a last day, which no command leaves, starts at 1', async () => {
    const { kid, pet, phoneOf } = await carer();
    await seedStreak(kid.id, { current: 0, last_day: null });

    await success(await takeCare(await phoneOf('kid'), pet.id, 'feed'));

    expect(await figures(kid.id)).toEqual([1, 1, TODAY]);
  });
});

describe('a cut (E05-REQ-53)', () => {
  it('E05-REQ-53 (D-E05-03): nothing says so: no fact, nothing in the answers and nothing saved until a care', async () => {
    const { kid, pet, goTo } = await carer();
    const before = await seedStreak(kid.id, { current: 5, last_day: clanDay(NOW - 2 * DAY) });
    const phone = await goTo(NOW);
    const list = await success(await phone.get('/api/carogotchis'));
    expect(Object.keys(list.body).sort()).toEqual([
      'canAdopt',
      'carogotchis',
      'homeMax',
      'memberId',
      'pendingEggs',
      'serverNow',
    ]);
    expect(await streakOf(kid.id), 'reading does not break it').toEqual(before);

    const { body } = await success(await takeCare(phone, pet.id, 'feed'));

    expect(await figures(kid.id)).toEqual([1, 5, TODAY]);
    expect(await factTypes()).toEqual(['care.performed']);
    expect(await facts()).toMatchObject([{ payload: { action: 'feed' } }]);
    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'granted', 'serverNow', 'transitions']);
    expect(body.granted).toEqual([]);
  });
});

it('E05-REQ-34, E05-REQ-38: an egg from its adoption: five touches on one day are one day, and it gives its egg when it grows', async () => {
  const { world, clock, phoneOf } = await setUp();
  const { kid } = world;
  const phone = await phoneOf('kid');
  const { carogotchi: egg } = await adopted(await adopt(phone));
  for (let touch = 1; touch <= 5; touch += 1) {
    await success(await takeCare(phone, egg.id, 'warm'));
  }
  expect(await figures(kid.id)).toEqual([1, 1, TODAY]);
  await hatched(await hatch(phone, egg.id));
  clock.advance(MINUTE);
  await update('carogotchis', egg.id, { growth_minutes: 4320 });

  const { body } = await success(await evolve(phone, egg.id));

  expect(body.granted).toMatchObject([{ kind: 'item' }, { kind: 'egg', reason: 'evolve' }]);
  expect(await eggKeys(kid.id)).toEqual([`adoption:${kid.id}`, `evolve-egg:${egg.id}`]);
  expect(await figures(kid.id)).toEqual([1, 1, TODAY]);
});
