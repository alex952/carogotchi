import { env } from 'cloudflare:workers';
import { transitionId } from '@caromagotchi/rules/care';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../../../test/support/browser';
import {
  type CarogotchiSeed,
  EMPTY,
  FULL,
  facts,
  listPetsOf,
  MINUTES_TO_GROW,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import {
  fillFamily,
  membersOf,
  retirementsOf,
  seedRoles,
  signInAs,
} from '../../../test/support/families';
import { rowById, rows, update } from '../../../test/support/inspect';
import { outcome } from '../../../test/support/pin-session';
import { reactivateMember, retireMember } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { withSession } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch } from '../../store/store';
import { listMine } from './commands';

// What each batch saves, and what may happen between its read and it. The acceptance tests are in
// `test/care-retirement`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const TEN_DAYS = 10 * 24 * 60 * MINUTE;
const pet = (id: string) => rowById('carogotchis', id);

type World = Awaited<ReturnType<typeof seedRoles>>;

/** The clan admin at that instant, who has just written their PIN. */
async function adminAt(
  { admin, codeA }: World,
  now: number,
  store = createD1Store(env.DB),
): Promise<ReturnType<typeof newBrowser>> {
  const clock = new TestClock();
  clock.advance(now - TEST_NOW);
  const phone = newBrowser({ clock, store });
  await withSession(phone, admin, codeA.id, {
    createdAt: now,
    lastUsedAt: now,
    pinVerifiedAt: now,
  });
  return phone;
}

const retireAt = async (world: World, now: number, store?: Parameters<typeof adminAt>[2]) =>
  outcome(await retireMember(await adminAt(world, now, store), world.kid.id));
const reactivateAt = async (world: World, now: number, memberId = world.kid.id) =>
  outcome(await reactivateMember(await adminAt(world, now), memberId));

/** The Member retired before the Carogotchis were saved with them. */
async function retiredUnsaved(world: World, retiredAt: number, seed: CarogotchiSeed = {}) {
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE members SET status = 'retired', pin_salt = NULL, pin_hmac = NULL WHERE id = ?",
    ).bind(world.kid.id),
    env.DB.prepare(
      'INSERT INTO member_retirements (id, member_id, retired_at, version) VALUES (?, ?, ?, 1)',
    ).bind(crypto.randomUUID(), world.kid.id, retiredAt),
  ]);
  return seedBaby(world.kid.id, seed);
}

describe('retiring a Member', () => {
  it('saves each Carogotchi as it is then, with the changes that were pending', async () => {
    const world = await seedRoles();
    const alone = await seedBaby(world.kid.id, { version: 4 });
    const fresh = await seedBaby(world.kid.id, {
      last_updated_at: TEST_NOW + 3 * 24 * 60 * MINUTE,
    });
    const another = await seedBaby(world.other.id);
    const retiredAt = TEST_NOW + 3 * 24 * 60 * MINUTE + 90_000;

    expect(await retireAt(world, retiredAt)).toBe('ok');

    expect(await pet(alone.id)).toMatchObject({
      ...EMPTY,
      wellbeing: 'sick',
      last_updated_at: retiredAt - 30_000,
      version: 5,
    });
    expect(await pet(fresh.id)).toEqual({
      ...fresh,
      food: 7197,
      hygiene: 7198,
      happiness: 7197,
      energy: 7198,
      growth_minutes: 1,
      last_updated_at: retiredAt - 30_000,
      version: 2,
    });
    expect(await pet(another.id)).toEqual(another);
    const common = {
      carogotchi_id: alone.id,
      actor_member_id: null,
      actor_family_id: null,
      owner_member_id: world.kid.id,
      owner_family_id: world.familyA.id,
      recorded_at: retiredAt,
    };
    const sad = TEST_NOW + 1920 * MINUTE;
    const sick = TEST_NOW + 3360 * MINUTE;
    expect(await facts()).toMatchObject([
      {
        ...common,
        id: transitionId(alone.id, {
          type: 'carogotchi.became_sad',
          occurredAt: sad,
          stats: ['food', 'happiness'],
        }),
        type: 'carogotchi.became_sad',
        occurred_at: sad,
        payload: { stats: ['food', 'happiness'] },
      },
      { ...common, type: 'carogotchi.became_sick', occurred_at: sick, payload: {} },
    ]);
    expect(await rows('daily_usage')).toEqual([]);
  });

  it('does not list them any more, even for a read that was already authorised', async () => {
    const world = await seedRoles();
    await seedBaby(world.kid.id);
    const services = { store: createD1Store(env.DB), now: TEST_NOW };
    expect((await listMine(services, world.kid.id)).carogotchis).toHaveLength(1);

    expect(await retireAt(world, TEST_NOW)).toBe('ok');

    expect((await listMine(services, world.kid.id)).carogotchis).toEqual([]);
  });

  it('keeps the state of one that was changed after that instant', async () => {
    const world = await seedRoles();
    const seeded = await seedBaby(world.kid.id, { last_updated_at: TEST_NOW + 5 * MINUTE });

    expect(await retireAt(world, TEST_NOW)).toBe('ok');
    expect(await pet(seeded.id)).toEqual({ ...seeded, version: 2 });

    expect(await reactivateAt(world, TEST_NOW + TEN_DAYS)).toBe('ok');
    expect(await pet(seeded.id)).toEqual({
      ...seeded,
      last_updated_at: TEST_NOW + 5 * MINUTE + TEN_DAYS,
      version: 3,
    });
    expect(await facts()).toEqual([]);
  });

  it('leaves out an egg that arrives after the read, and coming back moves it', async () => {
    const world = await seedRoles();
    const known = await seedBaby(world.kid.id);
    let egg: Awaited<ReturnType<typeof seedCarogotchi>> | undefined;
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        egg = await seedCarogotchi(world.kid.id, { last_updated_at: TEST_NOW + 5 });
      },
    });

    expect(await retireAt(world, TEST_NOW, store)).toBe('ok');

    expect(guardedBatches()).toBe(1);
    expect(await pet(known.id)).toMatchObject({ version: 2 });
    expect(await pet(String(egg?.id))).toEqual(egg);
    expect(await reactivateAt(world, TEST_NOW + TEN_DAYS)).toBe('ok');
    expect(await pet(String(egg?.id))).toEqual({
      ...egg,
      last_updated_at: TEST_NOW + 5 + TEN_DAYS,
      version: 2,
    });
  });

  it.each([
    ['one care: it repeats and saves the new state', 1, 2],
    ['a care before every attempt: the last one leaves the Carogotchi out', 3, 3],
  ])('is not stopped by %s', async (_, cares, attempts) => {
    const world = await seedRoles();
    const { id } = await seedBaby(world.kid.id, {
      food: 3000,
      hygiene: 3000,
      happiness: 3000,
      energy: 7200,
    });
    const retiredAt = TEST_NOW + 90_000;
    const clock = new TestClock();
    clock.advance(90_000);
    const kid = newBrowser({ clock });
    await signInAs(kid, world.kid, world.codeA.id);
    const actions = ['feed', 'clean', 'play'].slice(0, cares);
    const batches: Batch[] = [];
    let cared: unknown;
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: async () => {
        const action = actions.shift();
        if (!action) return;
        expect((await takeCare(kid, id, action)).status).toBe(200);
        cared = await pet(id);
      },
    });
    const watched = {
      ...store,
      commitBatch: (batch: Batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return store.commitBatch(batch);
      },
    };

    expect(await retireAt(world, retiredAt, watched)).toBe('ok');

    expect(guardedBatches()).toBe(attempts);
    expect((await membersOf(world.familyA.id)).find((one) => one.id === world.kid.id)?.status).toBe(
      'retired',
    );
    expect((await facts()).map((fact) => (fact as { type?: unknown }).type)).toEqual(
      Array.from({ length: cares }, () => 'care.performed'),
    );
    const saved = attempts < 3;
    const versionBefore = (cared as { version: number }).version;
    expect(await pet(id)).toEqual({
      ...(cared as object),
      version: saved ? versionBefore + 1 : versionBefore,
    });
    const last = batches.at(-1);
    expect(last?.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'memberActive',
      ...(saved ? ['versionIs'] : []),
    ]);
    // The three of the retirement and its event, and nothing of the Carogotchi in the last one.
    expect(last?.statements).toHaveLength(saved ? 5 : 4);
  });

  it('includes them all, however many they are', async () => {
    const world = await seedRoles();
    for (let number = 0; number < 55; number += 1) await seedBaby(world.kid.id);

    expect(await retireAt(world, TEST_NOW + MINUTE)).toBe('ok');
    expect(new Set((await rows('carogotchis')).map(({ version }) => version))).toEqual(
      new Set([2]),
    );
    expect(await reactivateAt(world, TEST_NOW + MINUTE + TEN_DAYS)).toBe('ok');

    const after = await rows('carogotchis');
    expect(after).toHaveLength(55);
    for (const row of after) {
      expect(row).toMatchObject({ last_updated_at: TEST_NOW + MINUTE + TEN_DAYS, version: 3 });
    }
  });
});

describe('reactivating a Member', () => {
  it('goes on as if the time away did not exist (example F)', async () => {
    const world = await seedRoles();
    const { id } = await seedBaby(world.kid.id, FULL);
    const retiredAt = TEST_NOW + 90_000;

    expect(await retireAt(world, retiredAt)).toBe('ok');
    const saved = await pet(id);
    expect(saved).toMatchObject({
      food: 7197,
      hygiene: 7198,
      happiness: 7197,
      energy: 7198,
      last_updated_at: TEST_NOW + MINUTE,
    });
    expect(await reactivateAt(world, retiredAt + TEN_DAYS)).toBe('ok');

    expect(await pet(id)).toEqual({
      ...saved,
      last_updated_at: TEST_NOW + MINUTE + TEN_DAYS,
      version: 3,
    });
    const reader = await adminAt(world, retiredAt + TEN_DAYS + 30_000);
    expect(await (await listPetsOf(reader, world.kid.id)).json()).toMatchObject({
      carogotchis: [{ stats: { food: 7194, hygiene: 7196, happiness: 7194, energy: 7196 } }],
    });
    expect(await facts()).toEqual([]);
  });

  it('settles first one that the retirement did not save, and moves its three instants', async () => {
    const world = await seedRoles();
    const retiredAt = TEST_NOW + 3 * 24 * 60 * MINUTE + 30_000;
    const now = retiredAt + TEN_DAYS;
    const { id } = await retiredUnsaved(world, retiredAt, { last_warmed_at: TEST_NOW - 7 });

    expect(await reactivateAt(world, now)).toBe('ok');

    expect(await pet(id)).toMatchObject({
      ...EMPTY,
      wellbeing: 'sick',
      last_warmed_at: TEST_NOW - 7 + TEN_DAYS,
      last_updated_at: retiredAt - 30_000 + TEN_DAYS,
      hatched_at: TEST_NOW,
      created_at: TEST_NOW,
      version: 2,
    });
    expect(await facts()).toMatchObject([
      {
        type: 'carogotchi.became_sad',
        occurred_at: TEST_NOW + 1920 * MINUTE,
        recorded_at: now,
        actor_member_id: null,
      },
      {
        type: 'carogotchi.became_sick',
        occurred_at: TEST_NOW + 3360 * MINUTE,
        recorded_at: now,
        actor_member_id: null,
      },
    ]);
  });

  it('moves since when it is sad', async () => {
    const world = await seedRoles();
    const { id } = await retiredUnsaved(world, TEST_NOW, {
      food: 1000,
      wellbeing: 'sad',
      sad_since: TEST_NOW - 600 * MINUTE,
    });

    expect(await reactivateAt(world, TEST_NOW + TEN_DAYS)).toBe('ok');

    expect(await pet(id)).toMatchObject({
      food: 1000,
      wellbeing: 'sad',
      sad_since: TEST_NOW - 600 * MINUTE + TEN_DAYS,
      last_updated_at: TEST_NOW + TEN_DAYS,
    });
  });

  it.each([
    ['at the same instant', 0],
    ['with a clock that went back', -5 * MINUTE],
  ])('%s only adds 1 to the version', async (_, elapsed) => {
    const world = await seedRoles();
    const seeded = await seedBaby(world.kid.id);

    expect(await retireAt(world, TEST_NOW)).toBe('ok');
    expect(await reactivateAt(world, TEST_NOW + elapsed)).toBe('ok');

    expect(await pet(seeded.id)).toEqual({ ...seeded, version: 3 });
    expect(await retirementsOf(world.kid.id)).toMatchObject([{ reactivated_at: TEST_NOW }]);
  });

  it('gives back as ready what was ready', async () => {
    const world = await seedRoles();
    await seedReadyEgg(world.kid.id, { created_at: TEST_NOW - 1 });
    await seedGrownBaby(world.kid.id);

    expect(await retireAt(world, TEST_NOW)).toBe('ok');
    expect(await reactivateAt(world, TEST_NOW + TEN_DAYS)).toBe('ok');

    const reader = await adminAt(world, TEST_NOW + TEN_DAYS);
    expect(await (await listPetsOf(reader, world.kid.id)).json()).toMatchObject({
      carogotchis: [{ hatchReady: true }, { evolveReady: true }],
    });
    expect((await rows('carogotchis')).map((row) => row.growth_minutes).sort()).toEqual([
      0,
      MINUTES_TO_GROW,
    ]);
  });

  it('changes nothing when it is refused', async () => {
    const world = await seedRoles();
    const seeded = await retiredUnsaved(world, TEST_NOW);
    await fillFamily(world.familyA.id);

    expect(await reactivateAt(world, TEST_NOW + TEN_DAYS)).toBe('family_full');

    expect(await pet(seeded.id)).toEqual(seeded);
    expect(await facts()).toEqual([]);
  });

  it('repeats when one of them is not the version that it read', async () => {
    const world = await seedRoles();
    const { id } = await retiredUnsaved(world, TEST_NOW);
    const now = TEST_NOW + TEN_DAYS;
    // No command can do it while its owner is retired, so the row is changed in D1.
    const { store, guardedBatches } = hookedStore({
      before: () => update('carogotchis', id, { food: 5000, version: 8 }),
    });

    const response = await reactivateMember(await adminAt(world, now, store), world.kid.id);

    expect(await outcome(response)).toBe('ok');
    expect(guardedBatches()).toBe(2);
    expect(await pet(id)).toMatchObject({ food: 5000, last_updated_at: now, version: 9 });
  });

  it('moves them once when two are asked for', async () => {
    const world = await seedRoles();
    const seeded = await retiredUnsaved(world, TEST_NOW);
    const now = TEST_NOW + TEN_DAYS;
    const { store } = hookedStore({ before: () => reactivateAt(world, now) });

    const second = await reactivateMember(await adminAt(world, now, store), world.kid.id);

    expect(await outcome(second)).toBe('state_changed');
    expect(await pet(seeded.id)).toEqual({ ...seeded, last_updated_at: now, version: 2 });
  });
});
