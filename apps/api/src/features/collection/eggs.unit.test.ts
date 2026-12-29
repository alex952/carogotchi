import { env } from 'cloudflare:workers';
import { species } from '@caromagotchi/content/data';
import { nextSeed, pick } from '@caromagotchi/rules/pick';
import { beforeEach, describe, expect, it } from 'vitest';
import { overtaken } from '../../../test/items/setup';
import { sameBrowser } from '../../../test/support/admin';
import type { Browser } from '../../../test/support/browser';
import {
  type CarogotchiSeed,
  evolve,
  facts,
  forgetEvolveEgg,
  listMine,
  newCommandId,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedStreak,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { forgetItemGrants, seedStack, takeCareWith } from '../../../test/support/items';
import { retiredByAdmin } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { signedIn } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch, Store } from '../../store/store';

// What the two commands that give an egg save, its draw and its races. The acceptance tests are in
// `test/collection`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const YESTERDAY = '2026-01-14';
const HUNGRY: CarogotchiSeed = { food: 3000, happiness: 3000 };

/** Written here again, so that the draw is checked against the content and not against itself. */
const DRAW = species.flatMap((one) =>
  one.origin === 'normal' && !one.retired ? [{ value: one.id, weight: one.drawWeight }] : [],
);

const eggs = async () =>
  (await rows('grants')).filter(({ kind, status }) => kind === 'egg' && status === 'pending');
const streaks = () => rows('streaks');
const eggFacts = async () =>
  (await facts()).filter((fact) => (fact as { type?: unknown }).type === 'egg.granted');
const typesOf = ({ facts: saved = [] }: Batch) => saved.map(({ type }) => type);
const tableOf = ({ sql }: { readonly sql: string }) =>
  /^\s*(?:INSERT INTO|UPDATE) (\w+)/.exec(sql)?.[1];
const grantedIn = async (response: Response) =>
  (await response.json<{ granted?: { kind: string; speciesId?: string }[] }>()).granted;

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

/** The kid, whose next care gives an egg, with one to feed and another that can grow and gives one. */
async function aboutToWin() {
  const { world, phone } = await signedIn();
  const { id: kid, family_id: family } = world.kid;
  const pet = await seedBaby(kid, HUNGRY);
  const grown = await seedGrownBaby(kid);
  await forgetEvolveEgg(grown.id);
  await seedStreak(kid, { current: 2, last_day: YESTERDAY });
  return { world, phone, kid, family, pet, grown };
}

const occasions: readonly [
  string,
  (phone: Browser, ids: { pet: string; grown: string }, commandId?: string) => Promise<Response>,
  (ids: { kid: string; grown: string }) => string,
][] = [
  [
    'streak',
    (phone, { pet }, id) => takeCare(phone, pet, 'feed', id),
    ({ kid }) => `streak:${kid}:2026-01-15`,
  ],
  [
    'evolve',
    (phone, { grown }, id) => evolve(phone, grown, id),
    ({ grown }) => `evolve-egg:${grown}`,
  ],
];

describe('the batch', () => {
  it('of a care with an item on a day that gives an egg', async () => {
    const { phone, kid, pet } = await aboutToWin();
    await forgetItemGrants(kid);
    await seedStack(kid, 'galleta', 1);
    const { store, batches } = watched();

    const response = await takeCareWith(sameBrowser(phone, { store }), pet.id, 'feed', 'galleta');

    expect(response.status).toBe(200);
    expect(batches).toHaveLength(1);
    const [batch] = batches as [Batch];
    expect(batch.guards).toMatchObject([
      { name: 'memberActive' },
      { name: 'versionIs', table: 'carogotchis', id: pet.id },
      { name: 'itemQuantityAtLeast' },
      { name: 'versionIs', table: 'streaks', id: kid, version: 1 },
      { name: 'usageBelow' },
    ]);
    expect(batch.statements.map(tableOf)).toEqual([
      'carogotchis',
      'item_stacks',
      'grants',
      'item_stacks',
      'streaks',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(typesOf(batch)).toEqual(['care.performed', 'item.used', 'item.granted', 'egg.granted']);
  });

  it('of a growth', async () => {
    const { phone, kid, grown } = await aboutToWin();
    await forgetItemGrants(kid);
    const { store, batches } = watched();

    expect((await evolve(sameBrowser(phone, { store }), grown.id)).status).toBe(200);

    const [batch] = batches as [Batch];
    expect(batch.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'versionIs',
      'usageBelow',
    ]);
    expect(batch.statements.map(tableOf)).toEqual([
      'carogotchis',
      'grants',
      'item_stacks',
      'grants',
      'daily_usage',
      'command_receipts',
    ]);
    expect(typesOf(batch)).toEqual(['carogotchi.evolved', 'item.granted', 'egg.granted']);
    // Growing is not a care.
    expect(await streaks()).toMatchObject([{ current: 2, version: 1 }]);
  });

  it('of the first care of all has no guard for the streak', async () => {
    const { phone, kid, pet } = await aboutToWin();
    await env.DB.prepare('DELETE FROM streaks').run();
    const { store, batches } = watched();
    expect((await takeCare(sameBrowser(phone, { store }), pet.id, 'feed')).status).toBe(200);
    expect(batches[0]?.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'versionIs',
      'usageBelow',
    ]);
    expect(await streaks()).toMatchObject([{ member_id: kid, current: 1, version: 1 }]);
  });
});

describe.each(occasions)('an egg by %s', (reason, send, keyOf) => {
  it('its row, its fact and its answer, also with the house full', async () => {
    const { phone, kid, family, pet, grown } = await aboutToWin();
    await seedCarogotchi(kid);
    // Behind the saved state: the fact is dated as the others of its command.
    const lived = TEST_NOW + 5 * MINUTE;
    await env.DB.prepare('UPDATE carogotchis SET last_updated_at = ?').bind(lived).run();

    const granted = await grantedIn(await send(phone, { pet: pet.id, grown: grown.id }));

    const [row, ...rest] = await eggs();
    expect(rest).toEqual([]);
    const speciesId = pick(DRAW, 0);
    expect(row).toEqual({
      id: expect.any(String),
      grant_key: keyOf({ kid, grown: grown.id }),
      member_id: kid,
      kind: 'egg',
      content_id: speciesId,
      reason,
      status: 'pending',
      carogotchi_id: null,
      clan_day: '2026-01-15',
      created_at: TEST_NOW,
      delivered_at: null,
      version: 1,
    });
    expect(granted).toEqual([{ kind: 'egg', grantId: row?.id, speciesId, reason }]);
    expect((await facts()).at(-1)).toMatchObject({
      type: 'egg.granted',
      actor_member_id: kid,
      actor_family_id: family,
      owner_member_id: kid,
      owner_family_id: family,
      carogotchi_id: null,
      origin: 'normal',
      occurred_at: lived,
      recorded_at: TEST_NOW,
      payload: { speciesId, reason },
    });
    expect(await (await listMine(phone)).json()).toMatchObject({
      pendingEggs: [{ grantId: row?.id, speciesId, reason }],
    });
  });

  it('the same request twice, and five times at once, gives the same one', async () => {
    const { phone, pet, grown } = await aboutToWin();
    const ids = { pet: pet.id, grown: grown.id };
    const commandId = newCommandId();
    const answers = await Promise.all(
      Array.from({ length: 5 }, async () => (await send(phone, ids, commandId)).json()),
    );
    answers.push(await (await send(phone, ids, commandId)).json());
    for (const answer of answers) expect(answer).toEqual(answers[0]);
    expect(await eggs()).toHaveLength(1);
    expect(await eggFacts()).toHaveLength(1);
  });

  it('a key granted already gives nothing, and the command goes on', async () => {
    const { phone, kid, pet, grown } = await aboutToWin();
    await grantKey(kid, keyOf({ kid, grown: grown.id }));
    const response = await send(phone, { pet: pet.id, grown: grown.id });
    expect(response.status).toBe(200);
    expect(await grantedIn(response)).toEqual([]);
    expect(await eggs()).toHaveLength(1);
    expect(await eggFacts()).toEqual([]);
  });

  it('a key taken before the batch: the next attempt gives nothing', async () => {
    const { phone, kid, pet, grown } = await aboutToWin();
    const race = overtaken(phone, () => grantKey(kid, keyOf({ kid, grown: grown.id })));
    const response = await send(race.phone, { pet: pet.id, grown: grown.id });
    expect(await grantedIn(response)).toEqual([]);
    expect(race.guardedBatches()).toBe(2);
    expect(await eggs()).toHaveLength(1);
  });

  it('a key taken in each attempt: a conflict, and nothing saved', async () => {
    const { phone, kid, pet, grown } = await aboutToWin();
    const key = keyOf({ kid, grown: grown.id });
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => grantKey(kid, key),
      after: () => env.DB.prepare('DELETE FROM grants WHERE grant_key = ?').bind(key).run(),
    });
    const before = await snapshotExceptRenewal();
    const response = await send(sameBrowser(phone, { store }), { pet: pet.id, grown: grown.id });
    expect(await response.json()).toMatchObject({ error: { code: 'conflict' } });
    expect(guardedBatches()).toBe(3);
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('the owner is retired before the batch: nothing is saved', async () => {
    const { world, phone, kid, pet, grown } = await aboutToWin();
    const race = overtaken(phone, () => retiredByAdmin(world, kid));
    expect((await send(race.phone, { pet: pet.id, grown: grown.id })).status).toBe(401);
    expect(await eggs()).toEqual([]);
    expect(await streaks()).toMatchObject([{ current: 2, version: 1 }]);
    expect(await rows('command_receipts')).toEqual([]);
  });
});

const grantKey = (memberId: string, key: string) =>
  env.DB.prepare(
    `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, clan_day,
       created_at, version)
     VALUES (?, ?, ?, 'egg', 'invented', 'streak', 'pending', '2026-01-15', ?, 1)`,
  )
    .bind(crypto.randomUUID(), key, memberId, TEST_NOW)
    .run();

describe('two commands at once', () => {
  it('a care and the growth of another one: an egg each', async () => {
    const { phone, pet, grown } = await aboutToWin();
    const race = overtaken(phone, () => evolve(phone, grown.id));
    expect(await grantedIn(await takeCare(race.phone, pet.id, 'feed'))).toMatchObject([
      { kind: 'egg', reason: 'streak' },
    ]);
    expect((await eggs()).map(({ reason }) => reason).sort()).toEqual(['evolve', 'streak']);
    expect(await eggFacts()).toHaveLength(2);
  });

  it('a care and the growth of the same one: the care is repeated, and an egg each', async () => {
    const { phone, kid } = await aboutToWin();
    const { id } = await seedGrownBaby(kid, HUNGRY);
    await forgetEvolveEgg(id);
    const race = overtaken(phone, () => evolve(phone, id));
    expect((await takeCare(race.phone, id, 'feed')).status).toBe(200);
    expect(race.guardedBatches()).toBe(2);
    expect((await eggs()).map(({ reason }) => reason).sort()).toEqual(['evolve', 'streak']);
  });

  it('two growths of the same one: one egg', async () => {
    const { phone, grown } = await aboutToWin();
    const race = overtaken(phone, () => evolve(phone, grown.id));
    expect(await (await evolve(race.phone, grown.id)).json()).toMatchObject({
      error: { details: { reason: 'not_baby' } },
    });
    expect(await eggs()).toHaveLength(1);
  });
});

describe('the draw', () => {
  // The places in the catalogue: without an item before, after one and after two.
  it.each([
    [0, [0, 0, 2]],
    [23, [0, 5, 4]],
    [72, [3, 0, 1]],
    [99, [5, 5, 4]],
  ])('the seed %i goes on where the items left it', async (seed, places) => {
    const { phone, kid } = await aboutToWin();
    phone.app.seed.value = seed;
    const drawn: unknown[] = [];
    let left = seed;
    for (const [items, action] of (['feed', 'feed', 'play'] as const).entries()) {
      const pet = await seedBaby(kid, HUNGRY);
      if (items > 0) await forgetItemGrants(kid);
      await env.DB.prepare("DELETE FROM grants WHERE reason = 'streak'").run();
      await seedStreak(kid, { current: 2, last_day: YESTERDAY });
      const granted = await grantedIn(await takeCare(phone, pet.id, action));
      expect(granted?.map(({ kind }) => kind)).toEqual([
        ...Array.from({ length: items }, () => 'item'),
        'egg',
      ]);
      expect(granted?.at(-1)?.speciesId).toBe(pick(DRAW, left));
      drawn.push(granted?.at(-1)?.speciesId);
      left = nextSeed(left);
    }
    expect(drawn).toEqual(places.map((place) => species[place]?.id));
  });

  it('a growth draws its item and then its egg', async () => {
    const { phone, kid, grown } = await aboutToWin();
    await forgetItemGrants(kid);
    phone.app.seed.value = 72;
    expect(await grantedIn(await evolve(phone, grown.id))).toMatchObject([
      { kind: 'item' },
      { kind: 'egg', speciesId: pick(DRAW, nextSeed(72)), reason: 'evolve' },
    ]);
  });

  it('waking up gives no egg, whatever the streak', async () => {
    const { phone, kid } = await aboutToWin();
    const { id } = await seedBaby(kid, { asleep: 1, energy: 3000 });
    expect(await grantedIn(await takeCare(phone, id, 'wake'))).toEqual([]);
    expect(await eggs()).toEqual([]);
    expect(await streaks()).toMatchObject([{ current: 2, version: 1 }]);
  });
});
