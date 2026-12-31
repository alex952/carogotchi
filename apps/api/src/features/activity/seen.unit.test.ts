import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { seedBaby } from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { marks, seedMark, seedWallFact } from '../../../test/support/wall';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { advanceMark, lastSeq, listReceivedFacts, readMark } from './seen';

// The rest of these is tried through its routes, in `wall/while-away.unit.test.ts`.

beforeEach(resetDatabase);

const store = createD1Store(testEnv.DB);

it('R330, R332: lists what others did, whole, after the mark and up to the limit', async () => {
  const { world } = await setUp();
  const { kid, other } = world;
  const [pet, own] = [await seedBaby(other.id), await seedBaby(kid.id)];
  const theirs = { actor: kid, owner: other };
  await seedWallFact('visit.made', { ...theirs, pet });
  const date = await seedWallFact('interaction.date', { ...theirs, pet, other: own });
  await seedWallFact('egg.granted', { ...theirs, origin: 'normal' });
  const egg = await seedWallFact('egg.granted', {
    ...theirs,
    origin: 'friendship',
    at: TEST_NOW - 1,
    payload: { speciesId: 'invented' },
  });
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
      seq: egg.seq,
      type: 'egg.granted',
      carogotchiId: null,
      otherCarogotchiId: null,
      occurredAt: TEST_NOW - 1,
      payload: { speciesId: 'invented' },
    },
  ];

  expect(await read(date.seq - 1, 200)).toStrictEqual(expected);
  expect(await read(date.seq - 1, 1)).toStrictEqual(expected.slice(0, 1));
  expect(await read(egg.seq, 200)).toEqual([]);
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

it('R329: the last `seq` is that of the whole Activity, and 0 without any', async () => {
  const { world } = await setUp();
  expect(await lastSeq(store)).toBe(0);
  await seedWallFact('care.performed', { actor: world.kid });
  const { seq } = await seedWallFact('care.performed', { actor: world.other });
  expect(await lastSeq(store)).toBe(seq);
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
