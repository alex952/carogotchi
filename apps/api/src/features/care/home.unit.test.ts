import { env } from 'cloudflare:workers';
import { clan } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppOptions, buildApp } from '../../../test/support/app';
import { Browser, newBrowser } from '../../../test/support/browser';
import {
  bringHome,
  DAILY_MAX,
  FULL,
  facts,
  listMine,
  newCommandId,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles, signInAs } from '../../../test/support/families';
import { rowById, rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { reactivateMember, retiredByAdmin, retireMember } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { signedIn, withSession } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// The batches of resting and coming home, and what may happen between their read and them. The
// acceptance tests are in `test/collection`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const pet = (id: string) => rowById('carogotchis', id);
const versionOfMember = async (id: string) => Number((await rowById('members', id))?.version);
const atHome = async () => (await rows('carogotchis')).filter(({ resting }) => resting === 0);
const count = async (table: string) => (await rows(table)).length;

/** `ok`, or the reason or else the code of the refusal. */
async function outcome(response: Response): Promise<string> {
  if (response.status === 200) return 'ok';
  const { error } = await response.json<{
    error: { code: string; details?: { reason?: string } };
  }>();
  return error.details?.reason ?? error.code;
}

/** The same phone, on an app with a store of the test's own. */
const phoneOn = (phone: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(phone.jar));

/** The same phone, with something that happens between the first read of a command and its batch. */
const interrupted = (phone: Browser, before: () => Promise<unknown>) => {
  const { store, guardedBatches } = hookedStore({ before });
  return { phone: phoneOn(phone, { store }), guardedBatches };
};

/** Keeps the batches with guards that go through it. */
function watched(): { store: Store; batches: Batch[] } {
  const real = createD1Store(env.DB);
  const batches: Batch[] = [];
  return {
    batches,
    store: {
      ...real,
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    },
  };
}

describe('the batch', () => {
  it('of a rest saves what time has done, the instant and its version, and moves the Member', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedAdult(world.kid.id, { food: 1443 });
    await seedBaby(world.kid.id);
    const member = await versionOfMember(world.kid.id);
    const { store, batches } = watched();
    const now = TEST_NOW + 10 * MINUTE + 30_000;
    const clock = new TestClock();
    clock.advance(now - TEST_NOW);

    const response = await sendToRest(phoneOn(phone, { store, clock }), id);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      serverNow: now,
      carogotchi: { id, resting: true, wellbeing: 'sad', version: 2, actions: { heal: 'resting' } },
    });
    expect(await pet(id)).toMatchObject({
      food: 1423,
      resting: 1,
      rested_at: now,
      last_updated_at: TEST_NOW + 10 * MINUTE,
      version: 2,
    });
    expect(batches).toHaveLength(1);
    expect(batches[0]?.guards).toMatchObject([
      { name: 'memberActive', memberId: world.kid.id },
      { name: 'versionIs', table: 'carogotchis', id, version: 1 },
      { name: 'nonEggAtHomeAtLeast', memberId: world.kid.id, min: 2 },
      { name: 'usageBelow', max: DAILY_MAX },
    ]);
    // Local D1 runs a batch at a time: only the version shows that the Member is written (AD-75).
    expect(await versionOfMember(world.kid.id)).toBe(member + 1);
    expect(await facts()).toMatchObject([
      {
        type: 'carogotchi.became_sad',
        actor_member_id: null,
        occurred_at: TEST_NOW + 2 * MINUTE,
        recorded_at: now,
      },
    ]);
    expect(await rows('daily_usage')).toMatchObject([{ count: 1 }]);
    expect(await count('command_receipts')).toBe(1);
  });

  it('of coming home moves its instants, and leaves no fact', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedResting(world.kid.id, TEST_NOW - DAY);
    await seedAdult(world.kid.id);
    const member = await versionOfMember(world.kid.id);
    const { store, batches } = watched();

    const response = await bringHome(phoneOn(phone, { store }), id);

    expect(await response.json()).toMatchObject({ carogotchi: { resting: false, stats: FULL } });
    expect(await pet(id)).toMatchObject({
      ...FULL,
      resting: 0,
      rested_at: null,
      last_updated_at: TEST_NOW,
      version: 2,
    });
    expect(batches[0]?.guards).toMatchObject([
      { name: 'memberActive', memberId: world.kid.id },
      { name: 'versionIs', table: 'carogotchis', id, version: 1 },
      { name: 'carogotchisAtHomeBelow', memberId: world.kid.id, max: clan.homeMax },
      { name: 'usageBelow', max: DAILY_MAX },
    ]);
    expect(await versionOfMember(world.kid.id)).toBe(member + 1);
    expect([await count('activity'), await count('command_receipts')]).toEqual([0, 1]);
  });
});

describe('why it is refused', () => {
  type Seeds = Parameters<typeof seedInOrder>[1];
  const resting = (memberId: string, seed = {}) => seedResting(memberId, TEST_NOW, seed);
  it.each<[string, typeof sendToRest, Seeds, string]>([
    ['rest: an egg, also the only one', sendToRest, [seedCarogotchi], 'not_adult'],
    ['rest: a baby', sendToRest, [seedBaby, seedAdult], 'not_adult'],
    ['rest: one that rests, before the count', sendToRest, [resting], 'resting'],
    [
      'rest: with two eggs',
      sendToRest,
      [seedAdult, seedCarogotchi, seedCarogotchi],
      'last_at_home',
    ],
    ['rest: with others that rest', sendToRest, [seedAdult, resting, resting], 'last_at_home'],
    ['rest: with a baby', sendToRest, [seedAdult, seedBaby], 'ok'],
    [
      'home: one at home, before the count',
      bringHome,
      [seedAdult, seedBaby, seedBaby],
      'not_resting',
    ],
    [
      'home: full, eggs too',
      bringHome,
      [resting, seedAdult, seedCarogotchi, seedCarogotchi],
      'home_full',
    ],
    ['home: with a place', bringHome, [resting, seedAdult, seedCarogotchi, resting], 'ok'],
  ])('%s', async (_case, send, seeds, expected) => {
    const { world, phone } = await signedIn();
    const [first] = (await seedInOrder(world.kid.id, seeds)) as { id: string }[];
    // Those of others count for nothing.
    await seedAdult(world.other.id);
    const before = await snapshotExceptRenewal();

    expect(await outcome(await send(phone, String(first?.id)))).toBe(expected);
    if (expected !== 'ok') expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('the limit of the day goes last', async () => {
    const { world, phone } = await signedIn();
    const only = await seedAdult(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);
    expect(await outcome(await sendToRest(phone, only.id))).toBe('last_at_home');
    await seedBaby(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const before = await snapshotExceptRenewal();
    expect(await outcome(await sendToRest(phone, only.id))).toBe('daily_limit_reached');
    expect(await outcome(await bringHome(phone, resting.id))).toBe('daily_limit_reached');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('nobody else can, and an administrator is not told of one that rests', async () => {
    const world = await seedRoles();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const phone = newBrowser();
    await signInAs(phone, world.admin, world.codeA.id);
    const before = await snapshotExceptRenewal();
    for (const send of [sendToRest, bringHome, takeCare]) {
      expect(await outcome(await send(phone, home.id))).toBe('forbidden');
      expect(await outcome(await send(phone, resting.id))).toBe('not_found');
    }
    expect(await outcome(await renamePet(phone, resting.id))).toBe('not_found');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('the same request, twice', () => {
  it.each([
    ['rest', sendToRest, seedAdult],
    ['come home', bringHome, (memberId: string) => seedResting(memberId)],
  ])('%s: one effect and the same answer, also after it was undone', async (_name, send, seed) => {
    const { world, phone } = await signedIn();
    const { id } = await seed(world.kid.id);
    await seedAdult(world.kid.id);
    const commandId = newCommandId();
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => send(phone, id, commandId)),
    );
    const answers = await Promise.all(responses.map((response) => response.json()));
    for (const answer of answers) expect(answer).toEqual(answers[0]);
    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200, 200, 200]);
    expect(await pet(id)).toMatchObject({ version: 2 });
    expect(await rows('daily_usage')).toMatchObject([{ count: 1 }]);

    const undo = send === sendToRest ? bringHome : sendToRest;
    expect(await outcome(await undo(phone, id))).toBe('ok');
    const undone = await pet(id);
    expect(await (await send(phone, id, commandId)).json()).toEqual(answers[0]);
    expect(await pet(id)).toEqual(undone);
    // The commandId is of that command only.
    expect(await outcome(await undo(phone, id, commandId))).toBe('validation_failed');
  });
});

describe('two commands at once', () => {
  it('ten come home to one place: one does', async () => {
    const { world, phone } = await signedIn();
    await seedAdult(world.kid.id);
    await seedCarogotchi(world.kid.id);
    const resting = await Promise.all(Array.from({ length: 10 }, () => seedResting(world.kid.id)));

    const outcomes = await Promise.all(
      resting.map(async ({ id }) => outcome(await bringHome(phone, id))),
    );

    expect(outcomes.sort()).toEqual([...Array.from({ length: 9 }, () => 'home_full'), 'ok']);
    expect(await atHome()).toHaveLength(clan.homeMax);
  });

  it('another comes home first, to the last place', async () => {
    const { world, phone } = await signedIn();
    await seedAdult(world.kid.id);
    await seedCarogotchi(world.kid.id);
    const one = await seedResting(world.kid.id);
    const other = await seedResting(world.kid.id);
    const { phone: slow } = interrupted(phone, () => bringHome(phone, other.id));

    expect(await outcome(await bringHome(slow, one.id))).toBe('home_full');

    expect(await pet(one.id)).toEqual(one);
    expect(await atHome()).toHaveLength(clan.homeMax);
  });

  it('the last two adults go to rest: one stays', async () => {
    const { world, phone } = await signedIn();
    const one = await seedAdult(world.kid.id);
    const other = await seedAdult(world.kid.id);
    await seedCarogotchi(world.kid.id);
    const { phone: slow } = interrupted(phone, () => sendToRest(phone, other.id));

    expect(await outcome(await sendToRest(slow, one.id))).toBe('last_at_home');

    expect(await pet(one.id)).toEqual(one);
    expect(await pet(other.id)).toMatchObject({ resting: 1 });
  });

  it('a care of the same one before its rest: both are applied', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedAdult(world.kid.id, { food: 3000 });
    await seedBaby(world.kid.id);
    const race = interrupted(phone, () => takeCare(phone, id, 'feed'));

    expect(await outcome(await sendToRest(race.phone, id))).toBe('ok');

    expect(race.guardedBatches()).toBe(2);
    expect(await pet(id)).toMatchObject({ food: 5880, resting: 1, version: 3 });
  });

  it('a rest before a care of the same one: the care is refused', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedAdult(world.kid.id, { food: 3000 });
    await seedBaby(world.kid.id);
    const { phone: slow } = interrupted(phone, () => sendToRest(phone, id));

    expect(await outcome(await takeCare(slow, id, 'feed'))).toBe('resting');

    expect(await pet(id)).toMatchObject({ food: 3000, resting: 1, version: 2 });
    expect([await count('activity'), await count('command_receipts')]).toEqual([0, 1]);
  });

  it('the same one comes home from two devices', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedResting(world.kid.id, TEST_NOW - DAY);
    const { phone: slow } = interrupted(phone, () => bringHome(phone, id));
    expect(await outcome(await bringHome(slow, id))).toBe('not_resting');
    expect(await pet(id)).toMatchObject({ last_updated_at: TEST_NOW, version: 2 });
  });

  it('an administrator renames one that goes to rest', async () => {
    const { world, phone } = await signedIn();
    const { id } = await seedAdult(world.kid.id);
    await seedBaby(world.kid.id);
    const admin = newBrowser();
    await signInAs(admin, world.admin, world.codeA.id);
    const { phone: slow } = interrupted(admin, () => sendToRest(phone, id));
    expect(await outcome(await renamePet(slow, id))).toBe('not_found');
    expect(await pet(id)).toMatchObject({ name: 'Brote', resting: 1, version: 2 });
  });

  it.each([
    ['rest', sendToRest, seedAdult, 2],
    ['come home', bringHome, (memberId: string) => seedResting(memberId), 1],
  ])('the owner is retired before their %s', async (_name, send, seed, version) => {
    const { world, phone } = await signedIn();
    const seeded = await seed(world.kid.id);
    await seedBaby(world.kid.id);
    const { phone: slow } = interrupted(phone, () => retiredByAdmin(world, world.kid.id));

    expect(await outcome(await send(slow, seeded.id))).toBe('unauthenticated');

    // The retirement saves only those at home.
    expect(await pet(seeded.id)).toEqual({ ...seeded, version });
    expect([await count('command_receipts'), await count('daily_usage')]).toEqual([0, 0]);
  });

  // On the last attempt a retirement saves no Carogotchi, so only `memberActive` sees it.
  it.each([
    ['rest', sendToRest, seedAdult],
    ['come home', bringHome, (memberId: string) => seedResting(memberId)],
  ])('a retirement that saved no Carogotchi still stops their %s', async (_name, send, seed) => {
    const { world, phone } = await signedIn();
    const seeded = await seed(world.kid.id);
    await seedBaby(world.kid.id);
    const { phone: slow } = interrupted(phone, () =>
      env.DB.prepare(
        "UPDATE members SET status = 'retired', pin_salt = NULL, pin_hmac = NULL WHERE id = ?",
      )
        .bind(world.kid.id)
        .run(),
    );
    expect(await outcome(await send(slow, seeded.id))).toBe('unauthenticated');
    expect(await pet(seeded.id)).toEqual(seeded);
  });
});

describe('with the retirement of the owner', () => {
  type World = Awaited<ReturnType<typeof signedIn>>['world'];

  /** The clan admin at that instant, who has just written their PIN. */
  async function adminAt({ admin, codeA }: World, now: number, store = createD1Store(env.DB)) {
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

  it('one that rests keeps its row and its version, and coming back moves its instants', async () => {
    const { world } = await signedIn();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id, TEST_NOW - DAY, {
      food: 1000,
      wellbeing: 'sad',
      sad_since: TEST_NOW - DAY - 600 * MINUTE,
    });
    const { store, batches } = watched();

    expect((await retireMember(await adminAt(world, TEST_NOW, store), world.kid.id)).status).toBe(
      200,
    );
    expect(await pet(resting.id)).toEqual(resting);
    expect(await pet(home.id)).toMatchObject({ version: 2 });
    expect(batches[0]?.guards.filter(({ name }) => name === 'versionIs')).toMatchObject([
      { id: home.id },
    ]);

    const back = await adminAt(world, TEST_NOW + 3 * DAY);
    expect((await reactivateMember(back, world.kid.id)).status).toBe(200);
    expect(await pet(resting.id)).toEqual({
      ...resting,
      last_updated_at: TEST_NOW + 2 * DAY,
      rested_at: TEST_NOW + 2 * DAY,
      sad_since: TEST_NOW + 2 * DAY - 600 * MINUTE,
      version: 2,
    });
    expect(await facts()).toEqual([]);
  });

  it.each([
    ['rest', sendToRest, seedAdult, 2],
    // Not one of those that the retirement read: it goes through at once and does not save it.
    ['come home', bringHome, (id: string) => seedResting(id, TEST_NOW - DAY), 1],
  ])(
    'a %s before its batch does not stop it, and the state is right after',
    async (_name, send, seed, attempts) => {
      const { world, phone } = await signedIn();
      const { id } = await seed(world.kid.id);
      await seedBaby(world.kid.id);
      let moved: unknown;
      const { store, guardedBatches } = hookedStore({
        before: async () => {
          expect(await outcome(await send(phone, id))).toBe('ok');
          moved = await pet(id);
        },
      });

      const admin = await adminAt(world, TEST_NOW, store);
      expect((await retireMember(admin, world.kid.id)).status).toBe(200);
      expect(guardedBatches()).toBe(attempts);
      expect(await pet(id)).toEqual(moved);

      const later = TEST_NOW + 3 * DAY;
      expect((await reactivateMember(await adminAt(world, later), world.kid.id)).status).toBe(200);
      expect(await pet(id)).toMatchObject({
        ...FULL,
        last_updated_at: later,
        rested_at: send === sendToRest ? later : null,
      });
    },
  );
});

it('the own list has those at home first, and past 200 leaves out the newest that rest', async () => {
  const { world, phone } = await signedIn();
  const resting: string[] = [];
  for (let age = 0; age < 200; age += 1) {
    const seed = { created_at: TEST_NOW - 1000 + age };
    resting.push((await seedResting(world.kid.id, TEST_NOW, seed)).id);
  }
  const home = await seedAdult(world.kid.id);

  const { carogotchis } = await (await listMine(phone)).json<{
    carogotchis: { id: string; resting: boolean }[];
  }>();

  expect(carogotchis.map(({ id }) => id)).toEqual([home.id, ...resting.slice(0, 199)]);
  expect(carogotchis.filter((one) => one.resting)).toHaveLength(199);
});
