import { env } from 'cloudflare:workers';
import { clan, species } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { overtaken, setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { type Browser, newBrowser } from '../../../test/support/browser';
import {
  adopt,
  bringHome,
  claimEgg,
  DAILY_MAX,
  evolve,
  facts,
  forgetEvolveEgg,
  listMine,
  newCommandId,
  seedAdoptionGrant,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles, signInAs } from '../../../test/support/families';
import { rowById, rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { retiredByAdmin, retireMember } from '../../../test/support/retirement';
import { DAY, signedIn } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Batch } from '../../store/store';

// The batch that brings an egg home, why it is refused and its races. The acceptance tests are in
// `test/collection`.

beforeEach(resetDatabase);

const grant = (id: string) => rowById('grants', id);
const versionOfMember = async (id: string) => Number((await rowById('members', id))?.version);
const atHome = async () => (await rows('carogotchis')).filter(({ resting }) => resting === 0);
const waiting = async () =>
  (await rows('grants')).filter(({ kind, status }) => kind === 'egg' && status === 'pending');

/** `ok`, or the reason or else the code of the refusal. */
async function outcome(response: Response | Promise<Response>): Promise<string> {
  const answer = await response;
  if (answer.ok) return 'ok';
  const { error } = await answer.json<{ error: { code: string; details?: { reason?: string } } }>();
  return error.details?.reason ?? error.code;
}

/** The kid on their phone, with that many at home, one of them an egg if there are two. */
async function kidWith(home: 0 | 1 | 2 | 3) {
  const { world, phone } = await signedIn();
  const seeds = [seedAdult, seedCarogotchi, seedBaby];
  const pets = [];
  for (const seed of seeds.slice(0, home)) pets.push(await seed(world.kid.id));
  return { world, phone, kid: world.kid.id, pets };
}

it('saves the egg, its delivery, the Member and one fact', async () => {
  const { phone, kid } = await kidWith(2);
  // Not the one of the other tests: a rare one, that was drawn when it was granted.
  const speciesId = String(species[3]?.id);
  const { id } = await seedPendingEgg(kid, { content_id: speciesId, created_at: TEST_NOW - DAY });
  const member = await versionOfMember(kid);
  const real = createD1Store(env.DB);
  const batches: Batch[] = [];
  const store = {
    ...real,
    commitBatch: (batch: Batch) => {
      if (batch.guards.length > 0) batches.push(batch);
      return real.commitBatch(batch);
    },
  };

  const response = await claimEgg(sameBrowser(phone, { store }), id);

  expect(response.status).toBe(201);
  const body = await response.json<{ carogotchi: { id: string } }>();
  expect(body).toMatchObject({
    serverNow: TEST_NOW,
    carogotchi: {
      ownerId: kid,
      speciesId,
      stage: 'egg',
      name: null,
      egg: { warmth: 0 },
      actions: { warm: 'ok' },
      resting: false,
      version: 1,
    },
  });
  expect(batches).toHaveLength(1);
  expect(batches[0]?.guards).toMatchObject([
    { name: 'memberActive', memberId: kid },
    { name: 'statusIs', table: 'grants', id, status: 'pending' },
    { name: 'carogotchisAtHomeBelow', memberId: kid, max: clan.homeMax },
    { name: 'usageBelow', max: DAILY_MAX },
  ]);
  expect(
    batches[0]?.statements.map(({ sql }) => /^\s*(?:INSERT INTO|UPDATE) (\w+)/.exec(sql)?.[1]),
  ).toEqual(['carogotchis', 'grants', 'members', 'daily_usage', 'command_receipts']);
  expect(await rowById('carogotchis', body.carogotchi.id)).toMatchObject({
    member_id: kid,
    species_id: speciesId,
    stage: 'egg',
    created_at: TEST_NOW,
    version: 1,
  });
  expect(await grant(id)).toMatchObject({
    status: 'delivered',
    carogotchi_id: body.carogotchi.id,
    created_at: TEST_NOW - DAY,
    delivered_at: TEST_NOW,
    version: 2,
  });
  // Local D1 runs a batch at a time: only the version shows that the Member is written (AD-75).
  expect(await versionOfMember(kid)).toBe(member + 1);
  expect(await facts()).toMatchObject([
    { type: 'carogotchi.adopted', carogotchi_id: body.carogotchi.id, owner_member_id: kid },
  ]);
  expect(await rows('daily_usage')).toMatchObject([{ count: 1 }]);
  // It is not a care.
  expect(await rows('streaks')).toMatchObject([{ current: 1, version: 1 }]);
  expect(await (await listMine(phone)).json()).toMatchObject({ pendingEggs: [] });
});

describe('why it is refused', () => {
  it('already claimed, then the house full and then the limit of the day', async () => {
    const { phone, kid, pets } = await kidWith(3);
    const { id } = await seedPendingEgg(kid);
    const adoption = await seedAdoptionGrant(kid, String(pets[0]?.id));
    await seedUsage(kid, DAILY_MAX);
    const before = await snapshotExceptRenewal();
    expect(await outcome(claimEgg(phone, adoption.id))).toBe('already_claimed');
    expect(await outcome(claimEgg(phone, id))).toBe('home_full');
    expect(await snapshotExceptRenewal()).toEqual(before);

    await env.DB.prepare('UPDATE carogotchis SET resting = 1, rested_at = ? WHERE id = ?')
      .bind(TEST_NOW, String(pets[0]?.id))
      .run();
    expect(await outcome(claimEgg(phone, id))).toBe('daily_limit_reached');
    expect(await waiting()).toHaveLength(1);
  });

  it('nobody but its owner finds it, whatever their role', async () => {
    const world = await seedRoles();
    const { id } = await seedPendingEgg(world.kid.id);
    const before = await snapshotExceptRenewal();
    for (const [member, code] of [
      [world.admin, world.codeA],
      [world.tutor, world.codeA],
      [world.other, world.codeB],
    ] as const) {
      const phone = newBrowser();
      await signInAs(phone, member, code.id);
      expect(await outcome(claimEgg(phone, id))).toBe('not_found');
    }
    expect(await outcome(claimEgg(newBrowser(), id))).toBe('unauthenticated');
    expect((await waiting()).map((egg) => egg.id)).toEqual([id]);
    expect((await rows('carogotchis')).length).toBe(before.carogotchis?.length);
  });
});

it('the same request, five times and later: one egg and the same answer', async () => {
  const { phone, kid } = await kidWith(1);
  const [{ id }, other] = [await seedPendingEgg(kid), await seedPendingEgg(kid)];
  const commandId = newCommandId();
  const responses = await Promise.all(
    Array.from({ length: 5 }, () => claimEgg(phone, id, commandId)),
  );
  responses.push(await claimEgg(phone, id, commandId));
  const answers = await Promise.all(responses.map((response) => response.json()));
  for (const answer of answers) expect(answer).toEqual(answers[0]);
  expect(responses.map(({ status }) => status)).toEqual([201, 201, 201, 201, 201, 201]);
  expect(await atHome()).toHaveLength(2);
  expect(await rows('daily_usage')).toMatchObject([{ count: 1 }]);
  // The commandId is of that egg only.
  expect(await outcome(claimEgg(phone, other.id, commandId))).toBe('validation_failed');
});

describe('two commands at once', () => {
  it('ten, claims and returns mixed, for one place: one does', async () => {
    const { phone, kid } = await kidWith(2);
    const eggs = await Promise.all(Array.from({ length: 5 }, () => seedPendingEgg(kid)));
    const resting = await Promise.all(Array.from({ length: 5 }, () => seedResting(kid)));

    const outcomes = await Promise.all([
      ...eggs.map(({ id }) => outcome(claimEgg(phone, id))),
      ...resting.map(({ id }) => outcome(bringHome(phone, id))),
    ]);

    expect(outcomes.sort()).toEqual([...Array.from({ length: 9 }, () => 'home_full'), 'ok']);
    expect(await atHome()).toHaveLength(clan.homeMax);
  });

  it.each<[string, (phone: Browser, egg: string, pet: string) => Promise<Response>, number]>([
    ['a claim of another egg', (phone, egg) => claimEgg(phone, egg), 1],
    ['a return', (phone, _egg, pet) => bringHome(phone, pet), 2],
  ])('%s takes the last place first: this one still waits', async (_case, first, left) => {
    const { phone, kid } = await kidWith(2);
    const [mine, other] = [await seedPendingEgg(kid), await seedPendingEgg(kid)];
    const resting = await seedResting(kid);
    const race = overtaken(phone, async () => {
      expect(await outcome(first(phone, other.id, resting.id))).toBe('ok');
    });

    expect(await outcome(claimEgg(race.phone, mine.id))).toBe('home_full');

    expect(await grant(mine.id)).toEqual(mine);
    expect(await waiting()).toHaveLength(left);
    expect(await atHome()).toHaveLength(clan.homeMax);
  });

  it('a claim takes the last place before a return', async () => {
    const { phone, kid } = await kidWith(2);
    const { id } = await seedPendingEgg(kid);
    const resting = await seedResting(kid);
    const race = overtaken(phone, () => claimEgg(phone, id));
    expect(await outcome(bringHome(race.phone, resting.id))).toBe('home_full');
    expect(await rowById('carogotchis', resting.id)).toEqual(resting);
    expect(await atHome()).toHaveLength(clan.homeMax);
  });

  it('the same egg from two devices comes home once', async () => {
    const { phone, kid } = await kidWith(1);
    const { id } = await seedPendingEgg(kid);
    const race = overtaken(phone, async () => {
      expect(await outcome(claimEgg(phone, id))).toBe('ok');
    });
    expect(await outcome(claimEgg(race.phone, id))).toBe('already_claimed');
    expect(await atHome()).toHaveLength(2);
    expect(await grant(id)).toMatchObject({ version: 2 });
    expect(await facts()).toHaveLength(1);
  });

  it('a rest of another one before it: both are applied', async () => {
    const { phone, kid, pets } = await kidWith(1);
    await seedBaby(kid);
    const { id } = await seedPendingEgg(kid);
    const member = await versionOfMember(kid);
    const race = overtaken(phone, () => sendToRest(phone, String(pets[0]?.id)));
    expect(await outcome(claimEgg(race.phone, id))).toBe('ok');
    expect(race.guardedBatches()).toBe(1);
    expect(await versionOfMember(kid)).toBe(member + 2);
    expect(await atHome()).toHaveLength(2);
  });

  it.each([
    ['by an administrator', retiredByAdmin],
    // On its last attempt a retirement saves no Carogotchi: only `memberActive` sees it.
    [
      'and nothing else changes',
      (_world: unknown, id: string) =>
        env.DB.prepare(
          "UPDATE members SET status = 'retired', pin_salt = NULL, pin_hmac = NULL WHERE id = ?",
        )
          .bind(id)
          .run(),
    ],
  ])('the owner is retired before it, %s: the egg still waits', async (_case, retire) => {
    const { world, phone, kid } = await kidWith(1);
    const egg = await seedPendingEgg(kid);
    const race = overtaken(phone, () => retire(world, kid));
    expect(await outcome(claimEgg(race.phone, egg.id))).toBe('unauthenticated');
    expect(await grant(egg.id)).toEqual(egg);
    expect(await rows('carogotchis')).toHaveLength(1);
    expect(await rows('command_receipts')).toEqual([]);
  });

  it('a claim before the batch of the retirement: it goes through, and coming back is right', async () => {
    const { world, clock, phoneOf, comeBack } = await setUp();
    const kid = world.kid.id;
    await seedAdult(kid);
    const { id } = await seedPendingEgg(kid);
    const later = await seedPendingEgg(kid);
    const phone = await phoneOf('kid');
    const race = overtaken(await phoneOf('admin'), async () => {
      expect(await outcome(claimEgg(phone, id))).toBe('ok');
    });

    expect((await retireMember(race.phone, kid)).status).toBe(200);
    const claimed = String((await grant(id))?.carogotchi_id);
    expect(await atHome()).toHaveLength(2);

    clock.advance(3 * DAY);
    const back = await comeBack();
    expect(await rowById('carogotchis', claimed)).toMatchObject({
      stage: 'egg',
      last_updated_at: TEST_NOW + 3 * DAY,
    });
    expect(await outcome(claimEgg(back, later.id))).toBe('ok');
  });
});

it('an egg that is won is brought home from the answer that gave it', async () => {
  const { phone, kid } = await kidWith(0);
  const { id } = await seedGrownBaby(kid);
  await forgetEvolveEgg(id);
  const { granted } = await (await evolve(phone, id)).json<{ granted: { grantId: string }[] }>();
  expect(await outcome(claimEgg(phone, String(granted[0]?.grantId)))).toBe('ok');
  // Neither of the two is the adoption.
  expect(await outcome(adopt(phone))).toBe('ok');
  expect(await atHome()).toHaveLength(clan.homeMax);
});
