/** The facts that pass through the store, the guard of the daily limit and the clean-up. */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedCarogotchi, seedUsage } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rows } from '../support/inspect';
import { clanDay, createD1Store, guards, newFact } from '../support/seams';
import { DAY, seedWorld } from '../support/world';

beforeEach(resetDatabase);

const store = () => createD1Store(testEnv.DB);

async function aFact(overrides: { id?: string } = {}) {
  const world = await seedWorld();
  const egg = await seedCarogotchi(world.kid.id);
  const person = { memberId: world.kid.id, familyId: world.familyA.id };
  return () =>
    newFact({
      type: 'care.performed',
      payload: { action: 'warm' },
      actor: person,
      owner: person,
      carogotchiId: egg.id,
      occurredAt: TEST_NOW,
      recordedAt: TEST_NOW,
      ...overrides,
    });
}

describe('facts of a batch', () => {
  it('E02-REQ-30: are saved in the batch and returned with a growing seq, in its order', async () => {
    const fact = await aFact();
    const first = fact();
    const second = fact();
    const third = fact();

    const one = await store().commitBatch({ guards: [], statements: [], facts: [first, second] });
    const two = await store().commitBatch({ guards: [], statements: [], facts: [third] });

    const confirmed = [...one.facts, ...two.facts];
    expect(confirmed.map(({ id }) => id)).toEqual([first.id, second.id, third.id]);
    const seqs = confirmed.map(({ seq }) => seq);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    expect(new Set(seqs).size).toBe(3);
    const stored = (await rows('activity')).sort((a, b) => Number(a.seq) - Number(b.seq));
    expect(stored.map(({ id, seq }) => [id, seq])).toEqual(
      confirmed.map(({ id, seq }) => [id, seq]),
    );
    expect(stored[0]).toMatchObject({ clan_day: clanDay(TEST_NOW), payload: '{"action":"warm"}' });
  });

  it.each([
    ['an action that leaves no fact', 'care.performed', { action: 'wake' }],
    ['a key that the type does not have', 'care.performed', { action: 'warm', name: 'Brote' }],
    ['a payload for a type without one', 'carogotchi.adopted', { name: 'Brote' }],
    ['a missing key', 'carogotchi.hatched', {}],
  ])('E02-REQ-30: newFact refuses %s', (_name, type, payload) => {
    const person = { memberId: crypto.randomUUID(), familyId: crypto.randomUUID() };

    expect(() =>
      // Deliberately against the types, which already forbid it.
      newFact({
        type,
        payload,
        owner: person,
        carogotchiId: crypto.randomUUID(),
        occurredAt: TEST_NOW,
        recordedAt: TEST_NOW,
      } as never),
    ).toThrow();
  });

  it('E02-REQ-30: a repeated id makes the whole batch fail', async () => {
    const id = crypto.randomUUID();
    const fact = await aFact({ id });
    await store().commitBatch({ guards: [], statements: [], facts: [fact()] });
    const before = await rows('daily_usage');

    await expect(
      store().commitBatch({
        guards: [],
        statements: [
          {
            sql: 'INSERT INTO daily_usage (member_id, usage_type, clan_day, count) SELECT actor_member_id, ?, ?, 1 FROM activity',
            params: ['command', clanDay(TEST_NOW)],
          },
        ],
        facts: [fact()],
      }),
    ).rejects.toThrow();

    expect(await rows('activity')).toHaveLength(1);
    expect(await rows('daily_usage')).toEqual(before);
  });

  it('E02-REQ-30: a false guard saves no fact', async () => {
    const fact = await aFact();
    const [egg] = await rows('carogotchis');

    await expect(
      store().commitBatch({
        guards: [guards.versionIs('carogotchis', String(egg?.id), 99)],
        statements: [],
        facts: [fact()],
      }),
    ).rejects.toThrow();

    expect(await rows('activity')).toEqual([]);
  });
});

describe('the guard of the daily limit', () => {
  it.each([
    ['without a row', undefined, true],
    ['one under the limit', 399, true],
    ['at the limit', 400, false],
    ['over the limit', 401, false],
  ])('E02-REQ-136: usageBelow %s', async (_name, count, holds) => {
    const world = await seedWorld();
    if (count !== undefined) await seedUsage(world.kid.id, count);

    const commit = store().commitBatch({
      guards: [guards.usageBelow(world.kid.id, clanDay(TEST_NOW), 400)],
      statements: [],
    });

    if (holds) await expect(commit).resolves.toBeDefined();
    else await expect(commit).rejects.toThrow();
  });

  it('E02-REQ-136: usageBelow looks only at that Member and that day', async () => {
    const world = await seedWorld();
    for (const { id } of [world.kid, world.admin, world.other]) {
      await seedUsage(id, 400, TEST_NOW - DAY);
      await seedUsage(id, 400, TEST_NOW + DAY);
    }
    const today = (memberId: string) =>
      store().commitBatch({
        guards: [guards.usageBelow(memberId, clanDay(TEST_NOW), 400)],
        statements: [],
      });
    await seedUsage(world.kid.id, 399);
    await seedUsage(world.admin.id, 400);
    await seedUsage(world.other.id, 398);

    await expect(today(world.kid.id)).resolves.toBeDefined();
    await expect(today(world.other.id)).resolves.toBeDefined();
    await expect(today(world.admin.id)).rejects.toThrow();
  });
});

describe('the clean-up of receipts', () => {
  /** «Limpieza» of the design, until E01 story 1.6 creates the weekly file. */
  const CLEAN_UP = 'DELETE FROM command_receipts WHERE created_at <= ? - 604800000';

  it('E02-REQ-35: the documented statement deletes the receipts of 7 days or more, and no other', async () => {
    const world = await seedWorld();
    const ages = { fresh: 0, almost: 7 * DAY - 1, week: 7 * DAY, older: 30 * DAY };
    for (const [command, age] of Object.entries(ages)) {
      await testEnv.DB.prepare(
        'INSERT INTO command_receipts (member_id, command_id, request_hash, status, response, ' +
          "created_at) VALUES (?, ?, 'h', 200, '{}', ?)",
      )
        .bind(world.kid.id, command, TEST_NOW - age)
        .run();
    }

    await testEnv.DB.prepare(CLEAN_UP).bind(TEST_NOW).run();

    expect((await rows('command_receipts')).map((row) => row.command_id).sort()).toEqual([
      'almost',
      'fresh',
    ]);
  });
});
