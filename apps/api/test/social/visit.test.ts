/** `POST /api/carogotchis/{id}/visit`: what it writes down, once a day, and what it leaves alone. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clockOf, DAY, kept, NOW, recorded, setUp, tableOf } from '../collection/setup';
import { success } from '../support/adoption';
import { MINUTE } from '../support/care';
import {
  DAILY_MAX,
  EMPTY,
  facts,
  forgetStreak,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { clanOf as clanOfSizes, during, readWeek, seedFact } from '../support/metrics';
import { clanDay, guards, LOG_KEYS } from '../support/seams';
import {
  clanOf,
  LIMITS,
  pageOf,
  pagePath,
  usesOf,
  visit,
  visited,
  visitFacts,
  visitRow,
  visits,
} from '../support/social';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const HOUR = 60 * MINUTE;

/** The kid and a baby of the other Family. */
async function neighbours() {
  const context = await setUp();
  const pet = await seedBaby(context.world.other.id);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

describe('the first of the day', () => {
  it('E06-REQ-14: leaves its row, its use and its fact, and nothing else', async () => {
    const { world, pet, phone } = await neighbours();
    const { kid, other, familyA, familyB } = world;
    const before = await kept();

    await visited(phone, pet.id);

    expect(await visits()).toEqual([visitRow(kid, pet)]);
    const [made, ...more] = await facts();
    expect(more).toEqual([]);
    expect(made).toEqual({
      seq: expect.any(Number),
      id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
      type: 'visit.made',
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
      payload: {},
    });
    // No receipt, item, streak, egg or change of the Carogotchi (D-E06-38).
    const day = { member_id: kid.id, usage_type: 'visit', clan_day: clanDay(NOW), count: 1 };
    expect(await kept()).toEqual({ ...before, activity: [made], usage: [day] });
  });

  it('E06-REQ-14: goes in one batch, with its three guards in order', async () => {
    const { world, pet, phone } = await neighbours();
    const sent = recorded(phone);

    await visited(sent.phone, pet.id);

    expect(sent.batches).toHaveLength(1);
    const [batch] = sent.batches;
    expect(batch?.guards).toEqual([
      guards.memberActive(world.kid.id),
      guards.memberActive(world.other.id),
      guards.usageBelow(world.kid.id, clanDay(NOW), LIMITS.visit, 'visit'),
    ]);
    expect(batch?.statements.map(tableOf)).toEqual(['visits', 'daily_usage']);
    expect(batch?.facts?.map(({ type }) => type)).toEqual(['visit.made']);
  });

  it.each([
    ['an egg', (id: string) => seedCarogotchi(id)],
    ['one that sleeps', (id: string) => seedAdult(id, { asleep: 1, energy: 100 })],
    ['one that is sick', (id: string) => seedBaby(id, { ...EMPTY, wellbeing: 'sick' })],
  ])('E06-REQ-14: to %s too', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seed(world.other.id);

    await visited(await phoneOf('kid'), pet.id);

    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
    expect((await rows('carogotchis'))[0]).toEqual(pet);
  });

  it('E06-REQ-14: to one of the same Family, with both Families in the fact', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.tutor.id);

    await visited(await phoneOf('kid'), pet.id);

    expect(await visitFacts()).toMatchObject([
      {
        actor_member_id: world.kid.id,
        actor_family_id: world.familyA.id,
        owner_member_id: world.tutor.id,
        owner_family_id: world.familyA.id,
      },
    ]);
  });

  it('E06-REQ-14 (AD-3): does not save what time has done to it', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, { last_updated_at: NOW - 3400 * MINUTE });

    await visited(await phoneOf('kid'), pet.id);

    expect(await rows('carogotchis')).toEqual([pet]);
    expect((await facts()).map((fact) => (fact as { type?: string }).type)).toEqual(['visit.made']);
  });

  it('E06-REQ-14: never happens before what was last saved of it', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, { last_updated_at: NOW + 5 * MINUTE });

    await visited(await phoneOf('kid'), pet.id);

    expect(await visitFacts()).toMatchObject([
      { occurred_at: NOW + 5 * MINUTE, recorded_at: NOW, clan_day: clanDay(NOW) },
    ]);
    expect(await visits()).toMatchObject([{ visited_at: NOW }]);
  });
});

describe('again', () => {
  it('E06-REQ-15: on the same day saves nothing', async () => {
    const { pet, phone, clock } = await neighbours();
    await visited(phone, pet.id);
    const [before, written] = [await kept(), await visits()];

    clock.advance(HOUR);
    await visited(phone, pet.id);

    expect(await visits()).toEqual(written);
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-15: on the next day is another one', async () => {
    const { world, pet, phone } = await neighbours();

    await visited(phone, pet.id);
    await visited(clockOf(phone, DAY), pet.id);

    expect(await visits()).toEqual([visitRow(world.kid, pet), visitRow(world.kid, pet, NOW + DAY)]);
    expect(await visitFacts()).toHaveLength(2);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 1 });
    expect(await usesOf(world.kid.id, NOW + DAY)).toEqual({ visit: 1 });
  });

  it('E06-REQ-15: the day changes at midnight in Madrid', async () => {
    const { world, pet, phone } = await neighbours();
    // `NOW` is at 12:00 UTC on 15 January: 23:00 UTC is midnight there.
    const [before, after] = [11 * HOUR - 1, 11 * HOUR];

    await visited(clockOf(phone, before), pet.id);
    expect(await visits()).toHaveLength(1);
    await visited(clockOf(phone, after), pet.id);

    expect(await visits()).toEqual([
      visitRow(world.kid, pet, NOW + before),
      visitRow(world.kid, pet, NOW + after),
    ]);
    expect((await visits()).map((row) => row.clan_day)).toEqual(['2026-01-15', '2026-01-16']);
  });

  it('E06-REQ-15: and not at that of UTC', async () => {
    const { pet, phone } = await neighbours();

    await visited(clockOf(phone, 11.5 * HOUR), pet.id);
    await visited(clockOf(phone, 12.5 * HOUR), pet.id);

    expect(await visits()).toMatchObject([
      { clan_day: '2026-01-16', visited_at: NOW + 11.5 * HOUR },
    ]);
  });

  it('E06-REQ-15: of another Member, or to another Carogotchi, is written down', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const second = await seedBaby(world.other.id);

    await visited(phone, pet.id);
    await visited(phone, second.id);
    await visited(await phoneOf('tutor'), pet.id);

    expect(await visits()).toHaveLength(3);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 2 });
    expect(await usesOf(world.tutor.id)).toEqual({ visit: 1 });
  });
});

describe('the limit of the day', () => {
  it('E06-REQ-89: of 21, one after another, the last is not written down nor told', async () => {
    const { world, phoneOf } = await setUp();
    const ids = await seedMany(world.other.id, LIMITS.visit + 1, NOW - DAY, { stage: 'baby' });
    const phone = await phoneOf('kid');
    for (const id of ids.slice(0, -1)) await visited(phone, id);
    expect(await visits()).toHaveLength(20);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 20 });
    const before = await kept();

    await visited(phone, String(ids.at(-1)));

    expect(await visits()).toHaveLength(20);
    expect(await kept()).toEqual(before);
  });

  it('E06-REQ-89: is of each Member', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.tutor.id, LIMITS.visit, NOW, 'visit');
    await seedUsage(world.other.id, LIMITS.visit, NOW, 'visit');

    await visited(phone, pet.id);

    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
  });

  it('E06-REQ-89: the next day starts from 0', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.visit, NOW, 'visit');

    await visited(phone, pet.id);
    expect(await visits()).toEqual([]);
    expect((await pageOf(phone, pet.id)).carogotchi.id).toBe(pet.id);

    await visited(clockOf(phone, DAY), pet.id);
    expect(await visits()).toHaveLength(1);
    expect(await usesOf(world.kid.id, NOW + DAY)).toEqual({ visit: 1 });
  });

  it('E06-REQ-15, E06-REQ-89: the 400 commands are another one', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, DAILY_MAX);

    await visited(phone, pet.id);

    expect(await visits()).toHaveLength(1);
    expect(await usesOf(world.kid.id)).toEqual({ command: DAILY_MAX, visit: 1 });
  });

  it('E06-REQ-15: a visit takes none of the uses of today', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, 1, NOW, 'help');

    await visited(phone, pet.id);

    expect((await pageOf(phone, pet.id)).interactions).toMatchObject({
      help: { used: 1 },
      gift: { used: 0 },
      emote: { used: 0 },
    });
  });
});

describe('what it does not count for', () => {
  it('D-E06-38: it starts no streak and wins nothing, and the first care of that day still does', async () => {
    const { world, pet, phone } = await neighbours();
    const own = await seedBaby(world.kid.id, { food: 2000 });
    await forgetStreak(world.kid.id);
    const grants = await rows('grants');

    await visited(phone, pet.id);
    expect((await rows('streaks')).filter((row) => row.member_id === world.kid.id)).toEqual([]);
    expect(await rows('grants')).toEqual(grants);
    expect(await rows('item_stacks')).toEqual([]);

    await success(await takeCare(phone, own.id, 'feed'));
    expect(await rows('streaks')).toContainEqual(
      expect.objectContaining({ member_id: world.kid.id, current: 1, last_day: clanDay(NOW) }),
    );
  });

  it('E06-REQ-14 (AD-96): a Family that only visits is not an active one', async () => {
    const world = await clanOfSizes(1, 1);
    const [first, second] = world.families.map(({ members }) => members[0]);
    if (!first || !second) throw new Error('there are two Families of one');
    for (const day of [0, 1, 2, 3, 4]) {
      await seedFact({ type: 'visit.made', at: during(1, day), actor: first, owner: second });
    }

    const found = await readWeek(world, 1);

    expect(found.okr1).toEqual({ activeFamilies: 0, families: 2 });
    expect(found.okr2).toEqual({ constantMembers: 0, members: 2 });
  });
});

describe('what is told of it', () => {
  it('E06-REQ-14 (AD-16): neither its owner nor anybody else learns who came', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const paths = [
      '/api/clan',
      pagePath(pet.id),
      '/api/carogotchis',
      `/api/members/${world.other.id}/carogotchis`,
      '/api/me',
      '/api/items',
    ];
    const owner = await phoneOf('other');
    const tutor = await phoneOf('tutor');
    const read = async () => {
      const found = [];
      for (const one of [owner, tutor]) {
        for (const path of paths) found.push((await success(await one.get(path))).body);
      }
      return found;
    };
    const before = await read();

    await visited(phone, pet.id);

    expect(await read()).toEqual(before);
  });

  it('AD-16: no name is stored with it', async () => {
    const { world, pet, phone } = await neighbours();
    await visited(phone, pet.id);

    const text = JSON.stringify([await visits(), await visitFacts(), await rows('daily_usage')]);
    for (const name of [
      world.kid.display_name,
      world.other.display_name,
      world.familyA.name,
      world.familyB.name,
      String(pet.name),
    ]) {
      expect(text, name).not.toContain(name);
    }
  });

  it('AD-16: the log of the three routes has neither an id nor a name', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const own = await seedBaby(world.kid.id);
    const logs = captureConsole();

    await clanOf(phone);
    await pageOf(phone, pet.id);
    await visited(phone, pet.id);
    await visit(phone, own.id);
    await visit(phone, 'nope');
    await visit(phone, pet.id, { memberId: world.other.id });
    await clanOf(await phoneOf('admin'));

    const records = logs.lines.flat() as Record<string, unknown>[];
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    expect(records.map((record) => String(record[LOG_KEYS.route]).replace(/^[A-Z]+ /, ''))).toEqual(
      [
        '/api/clan',
        '/api/carogotchis/:id',
        '/api/carogotchis/:id/visit',
        '/api/carogotchis/:id/visit',
        '/api/carogotchis/:id/visit',
        '/api/carogotchis/:id/visit',
        '/api/clan',
      ],
    );
    const text = logs.text();
    for (const secret of [
      pet.id,
      own.id,
      String(pet.name),
      ...[world.kid, world.other, world.admin].flatMap((one) => [one.id, one.display_name]),
      ...[world.familyA, world.familyB].flatMap((one) => [one.id, one.name]),
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });
});
