import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { seedBaby } from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { marks, seedMark, seedWallFact } from '../../../test/support/wall';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { advanceMark, hasReceivedUpTo, listReceivedFacts, readMark } from './seen';

// The rest of these is tried through its routes, in `wall/while-away.unit.test.ts`.

beforeEach(resetDatabase);

const store = createD1Store(testEnv.DB);

it('R330, R332: lists what others did, whole, after the mark and up to the limit', async () => {
  const { world } = await setUp();
  const { kid, other } = world;
  const [pet, own] = [await seedBaby(other.id), await seedBaby(kid.id)];
  const theirs = { actor: kid, owner: other };
  await seedWallFact('visit.made', { ...theirs, pet });
  const egg = { ...theirs, origin: 'friendship', payload: { speciesId: 'invented' } } as const;
  // Before its date, and of another instant: neither is read (R377).
  await seedWallFact('egg.granted', egg);
  const date = await seedWallFact('interaction.date', { ...theirs, pet, other: own });
  await seedWallFact('egg.granted', { ...theirs, origin: 'normal' });
  await seedWallFact('egg.granted', { ...egg, at: TEST_NOW - 1 });
  const { seq: eggSeq } = await seedWallFact('egg.granted', egg);
  const read = (after: number, limit: number) =>
    listReceivedFacts(store, other.id, { after, limit });
  const of = { actorMemberId: kid.id, clanDay: '2026-01-15' };
  const expected = [
    {
      ...of,
      seq: date.seq,
      type: 'interaction.date',
      carogotchiId: pet.id,
      otherCarogotchiId: own.id,
      occurredAt: TEST_NOW,
      payload: { points: 2, level: 0 },
    },
    {
      ...of,
      seq: eggSeq,
      type: 'egg.granted',
      carogotchiId: null,
      otherCarogotchiId: null,
      occurredAt: TEST_NOW,
      payload: { speciesId: 'invented' },
    },
  ];

  expect(await read(date.seq - 1, 200)).toStrictEqual(expected);
  expect(await read(date.seq - 1, 1)).toStrictEqual(expected.slice(0, 1));
  // The mark parts the egg from its date.
  expect(await read(date.seq, 200)).toEqual([]);
  expect(await read(eggSeq, 200)).toEqual([]);
});

it('R335: a payload that is not JSON does not take the others with it', async () => {
  const { world } = await setUp();
  const pet = await seedBaby(world.other.id);
  const { id } = await seedWallFact('visit.made', { actor: world.kid, owner: world.other, pet });
  await testEnv.DB.prepare(
    `INSERT INTO activity SELECT seq + 1, ?, type, actor_member_id, actor_family_id, carogotchi_id,
       other_carogotchi_id, owner_member_id, owner_family_id, origin, clan_day, occurred_at,
       recorded_at, '{not json' FROM activity WHERE id = ?`,
  )
    .bind(crypto.randomUUID(), id)
    .run();

  const found = await listReceivedFacts(store, world.other.id, { after: 0, limit: 9 });

  expect(found.map(({ payload }) => payload)).toEqual([{}, undefined]);
});

it('R331: the mark is of each Member, and 0 without a row', async () => {
  const { world } = await setUp();
  await seedMark(world.kid.id, 7);
  expect(await readMark(store, world.kid.id)).toBe(7);
  expect(await readMark(store, world.other.id)).toBe(0);
});

it('R379: up to what somebody else did to theirs, and of nothing else', async () => {
  const { world } = await setUp();
  const { kid, other } = world;
  const [pet, own] = [await seedBaby(other.id), await seedBaby(kid.id)];
  const has = (seq: number) => hasReceivedUpTo(store, other.id, seq);
  expect(await has(1)).toBe(false);
  const seed = { actor: kid, owner: other };
  const date = await seedWallFact('interaction.date', { ...seed, pet, other: own });
  const egg = await seedWallFact('egg.granted', { ...seed, origin: 'friendship' });
  await seedWallFact('care.performed', { actor: other, pet });
  await seedWallFact('visit.made', { actor: other, owner: kid, pet: own });
  // Also once another device has marked the date: an egg that was told of can still be marked.
  await seedMark(other.id, date.seq);
  expect([await has(date.seq), await has(egg.seq), await has(egg.seq + 1)]).toEqual([
    true,
    true,
    false,
  ]);
});

it('R339: the mark only goes up, and only that of the Member', async () => {
  const { world } = await setUp();
  const { kid, other } = world;
  await seedMark(other.id, 1);
  for (const [upToSeq, stays] of [
    [5, 5],
    [3, 5],
    [5, 5],
    [6, 6],
  ] as const) {
    await store.commitBatch({ guards: [], statements: advanceMark(kid.id, upToSeq) });
    expect(await readMark(store, kid.id)).toBe(stays);
  }
  expect(await marks()).toHaveLength(2);
  expect(await readMark(store, other.id)).toBe(1);
});
