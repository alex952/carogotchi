/** `POST /api/eggs/{id}/claim`: who may, when, and what it saves. And the eggs that wait (AD-78). */
import { species, speciesById } from '@caromagotchi/content/data';
import { memberCarogotchisSchema } from '@caromagotchi/contracts/carogotchi';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { adopted, answer, listed, stored, success, usageOf } from '../support/adoption';
import {
  adopt,
  bringHome,
  claimEgg,
  DAILY_MAX,
  evolve,
  facts,
  hatch,
  listPetsOf,
  newCommandId,
  SPECIES,
  seedAdoptionGrant,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, sha256, snapshotExceptRenewal, update } from '../support/inspect';
import { retiredByAdmin } from '../support/retirement';
import { clanDay, createD1Store, loadEggGrant, startOfClanDay } from '../support/seams';
import { AN_UNKNOWN_ID, expectOk } from '../support/world';
import {
  DAY,
  expectRefusal,
  HOME_MAX,
  kept,
  MINUTE,
  member,
  NOW,
  recorded,
  setUp,
  streakOf,
  tableOf,
  type Who,
} from './setup';

beforeEach(resetDatabase);

const UUID = /^[0-9a-f-]{36}$/;
/** One that is not the first of the catalogue, so that a default would show. */
const RARE = String(species.find((one) => one.origin === 'normal' && one.rarity === 'rare')?.id);

const grantRow = async (id: string) => {
  const row = await rowById('grants', id);
  if (!row) throw new Error('the grant is gone');
  return row;
};

/** The kid, with an adult at home and an egg that has waited for ten days. */
async function waiting(seed: Parameters<typeof seedPendingEgg>[1] = {}) {
  const context = await setUp();
  const { kid } = context.world;
  const egg = await seedPendingEgg(kid.id, { content_id: RARE, ...seed });
  await seedAdult(kid.id);
  context.clock.advance(10 * DAY);
  return { ...context, kid, egg, phone: await context.phoneOf('kid') };
}

describe('bringing one home', () => {
  it('E05-REQ-42: there is a cold egg of its Species, and the grant says which and when', async () => {
    const { clock, kid, egg, phone } = await waiting();
    const [before, streak] = [await member(kid.id), await streakOf(kid.id)];
    const now = clock.now();

    const { body } = await success(await claimEgg(phone, egg.id), 201);

    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'serverNow']);
    const { id } = body.carogotchi as { id: string };
    expect(body).toMatchObject({
      serverNow: now,
      carogotchi: {
        id: expect.stringMatching(UUID),
        speciesId: RARE,
        stage: 'egg',
        name: null,
        egg: { warmth: 0, warmthToHatch: 5 },
        resting: false,
        actions: { warm: 'ok' },
        version: 1,
      },
    });
    const { hatch: newborn } = speciesById(RARE);
    expect(await stored(id)).toEqual({
      id,
      member_id: kid.id,
      species_id: RARE,
      name: null,
      stage: 'egg',
      warmth: 0,
      last_warmed_at: null,
      ...newborn,
      asleep: 0,
      wellbeing: 'well',
      sad_since: null,
      growth_minutes: 0,
      last_updated_at: now,
      created_at: now,
      hatched_at: null,
      evolved_at: null,
      resting: 0,
      rested_at: null,
      sick_help_count: 0,
      version: 1,
    });
    expect(await grantRow(egg.id)).toEqual({
      ...egg,
      status: 'delivered',
      carogotchi_id: id,
      delivered_at: now,
      version: 2,
    });
    expect(await member(kid.id)).toEqual({ ...before, version: Number(before.version) + 1 });
    expect(await streakOf(kid.id), 'it is not a care').toEqual(streak);
  });

  it('E05-REQ-42: leaves one fact, `carogotchi.adopted`, about the new one', async () => {
    const { clock, kid, egg, phone } = await waiting();

    const pet = await petOfClaim(await claimEgg(phone, egg.id));

    expect(await facts()).toEqual([
      {
        seq: expect.any(Number),
        id: expect.stringMatching(UUID),
        type: 'carogotchi.adopted',
        actor_member_id: kid.id,
        actor_family_id: kid.family_id,
        carogotchi_id: pet.id,
        other_carogotchi_id: null,
        owner_member_id: kid.id,
        owner_family_id: kid.family_id,
        origin: null,
        clan_day: clanDay(clock.now()),
        occurred_at: clock.now(),
        recorded_at: clock.now(),
        payload: {},
      },
    ]);
  });

  it('E05-REQ-42, E05-REQ-45: is one batch, with its guards and its statements', async () => {
    const { clock, kid, egg, phone } = await waiting();
    const seen = recorded(phone);

    await success(await claimEgg(seen.phone, egg.id), 201);

    expect(seen.batches).toHaveLength(1);
    expect(seen.batches[0]?.guards).toEqual([
      { name: 'memberActive', memberId: kid.id },
      { name: 'statusIs', table: 'grants', id: egg.id, status: 'pending' },
      { name: 'carogotchisAtHomeBelow', memberId: kid.id, max: HOME_MAX },
      {
        name: 'usageBelow',
        memberId: kid.id,
        usageType: 'command',
        clanDay: clanDay(clock.now()),
        max: DAILY_MAX,
      },
    ]);
    expect(seen.batches[0]?.statements.map(tableOf)).toEqual([
      'carogotchis',
      'grants',
      'members',
      'daily_usage',
      'command_receipts',
    ]);
    expect(seen.batches[0]?.facts?.map(({ type }) => type)).toEqual(['carogotchi.adopted']);
  });

  it('E05-REQ-42: it is one more from then on: in the list, to warm, to hatch and to grow', async () => {
    const { clock, kid, egg, phone, phoneOf, seen } = await waiting({ content_id: SPECIES.id });

    const pet = await petOfClaim(await claimEgg(phone, egg.id));

    const mine = await listed(phone);
    expect(mine.pendingEggs).toEqual([]);
    expect(mine.carogotchis.at(-1)).toMatchObject({ id: pet.id, stage: 'egg' });
    expect((await seen()).carogotchis.map(({ id }) => id)).toContain(pet.id);
    for (let touch = 0; touch < 5; touch += 1) await success(await takeCare(phone, pet.id, 'warm'));
    await success(await hatch(phone, pet.id));
    clock.advance(MINUTE);
    await update('carogotchis', pet.id, { growth_minutes: 4320 });
    const { body } = await success(await evolve(await phoneOf('kid'), pet.id));
    expect(body.granted).toMatchObject([{ kind: 'item' }, { kind: 'egg', reason: 'evolve' }]);
    expect((await rows('grants')).map((row) => row.grant_key)).toContain(`evolve-egg:${pet.id}`);
    expect((await listed(phone)).pendingEggs).toHaveLength(1);
    expect(kid.id).toBe(mine.memberId);
  });

  it('E05-REQ-39 (D-E05-07): it never expires', async () => {
    const { clock, egg, phoneOf } = await waiting();
    clock.advance(800 * DAY);
    const phone = await phoneOf('kid');
    expect((await listed(phone)).pendingEggs).toMatchObject([{ grantId: egg.id }]);

    await success(await claimEgg(phone, egg.id), 201);
  });

  it('E05-REQ-42: whoever has never adopted still can, and what they claimed is not that egg', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id);
    const phone = await phoneOf('kid');
    expect((await listed(phone)).canAdopt).toBe(true);

    await success(await claimEgg(phone, egg.id), 201);

    expect((await listed(phone)).canAdopt).toBe(true);
    await adopted(await adopt(phone));
    expect((await listed(phone)).canAdopt).toBe(false);
  });
});

const petOfClaim = async (response: Response) =>
  (await success(response, 201)).body.carogotchi as { id: string; speciesId: string };

describe('an egg of a Species that is retired', () => {
  const catalogue = [...species];
  afterEach(() => {
    species.splice(0, Number.POSITIVE_INFINITY, ...catalogue);
  });

  it('E05-REQ-42: that was granted before it was retired comes home all the same', async () => {
    const { egg, phone } = await waiting();
    const index = species.findIndex(({ id }) => id === RARE);
    // The content that the app reads too: it is the same module.
    species.splice(index, 1, { ...(species[index] as (typeof species)[number]), retired: true });

    expect((await listed(phone)).pendingEggs).toMatchObject([{ speciesId: RARE }]);
    expect((await petOfClaim(await claimEgg(phone, egg.id))).speciesId).toBe(RARE);
  });
});

describe('who may (E05-REQ-44, E05-REQ-52)', () => {
  const EVERYBODY: readonly Who[] = ['kid', 'tutor', 'admin', 'other', 'otherTutor'];

  it('E05-REQ-44: without a session it is unauthenticated', async () => {
    const { egg, phone } = await waiting();
    phone.jar.clear();
    const before = await kept();

    await expectEnvelope(await claimEgg(phone, egg.id), 401, 'unauthenticated');

    expect(await kept()).toEqual(before);
  });

  it('E05-REQ-44: with a temporary PIN it is forbidden, their own and that of another', async () => {
    const { egg, phone, kid, world } = await waiting();
    const hers = await seedPendingEgg(world.other.id);
    await update('members', kid.id, { pin_temporary: 1 });
    const before = await kept();

    for (const { id } of [egg, hers]) {
      expect(await answerOf(await claimEgg(phone, id))).toBe('403 forbidden');
    }

    expect(await kept()).toEqual(before);
  });

  it.each(EVERYBODY)('E05-REQ-44: the %s brings home their own', async (who) => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world[who].id);

    await success(await claimEgg(await phoneOf(who), egg.id), 201);

    expect(await rows('carogotchis')).toMatchObject([{ member_id: world[who].id }]);
  });

  it.each(EVERYBODY)(
    'E05-REQ-44 (D-E05-20): for the %s that of anybody else is not_found, as one that does not exist',
    async (who) => {
      const { world, phoneOf } = await setUp();
      const targets: string[] = [AN_UNKNOWN_ID, 'nope'];
      for (const owner of EVERYBODY) {
        const pet = await seedAdult(world[owner].id);
        if (owner !== who) {
          targets.push((await seedPendingEgg(world[owner].id)).id);
          // One at home already must not say so.
          targets.push((await seedAdoptionGrant(world[owner].id, pet.id)).id);
        }
      }
      // A clan admin sees who is retired, and still learns nothing here.
      targets.push((await seedPendingEgg(world.retired.id)).id);
      const phone = await phoneOf(who);
      const before = await kept();

      // Those of items, their own included.
      const items = (await rows('grants')).filter(({ kind }) => kind === 'item');
      expect(items.length).toBeGreaterThan(0);
      const found = new Set<string>();
      for (const id of [...targets, ...items.map((row) => String(row.id))]) {
        const response = await claimEgg(phone, id);
        const { error } = await expectEnvelope(response, 404, 'not_found');
        found.add(JSON.stringify({ ...error, requestId: undefined }));
      }

      expect(found.size, 'nothing tells one from another').toBe(1);
      expect(await kept()).toEqual(before);
    },
  );

  it('E05-REQ-44: a retired owner has no session, and once back it is theirs again', async () => {
    const { egg, kid, phone, retire, comeBack, phoneOf } = await waiting();
    await retire();
    const before = await kept();

    await expectEnvelope(await claimEgg(phone, egg.id), 401, 'unauthenticated');
    await expectEnvelope(await claimEgg(await phoneOf('admin'), egg.id), 404, 'not_found');

    expect(await kept()).toEqual(before);
    await success(await claimEgg(await comeBack(), egg.id), 201);
    expect(await rows('carogotchis')).toHaveLength(2);
    expect((await grantRow(egg.id)).member_id).toBe(kid.id);
  });
});

it('E05-REQ-44: the policy is given the egg of an active Member, claimed or not, and nothing else', async () => {
  const { world } = await setUp();
  const store = createD1Store(testEnv.DB);
  const pet = await seedAdult(world.kid.id);
  const [waits, came, ofRetired] = [
    await seedPendingEgg(world.kid.id),
    await seedAdoptionGrant(world.kid.id, pet.id),
    await seedPendingEgg(world.retired.id),
  ];
  const item = (await rows('grants')).find(({ kind }) => kind === 'item');

  for (const { id } of [waits, came]) {
    expect(await loadEggGrant(store, id)).toMatchObject({ grantId: id, memberId: world.kid.id });
  }
  for (const id of [ofRetired.id, String(item?.id), AN_UNKNOWN_ID, 'nope']) {
    expect(await loadEggGrant(store, id)).toEqual({});
  }
});

describe('when it is refused (E05-REQ-43)', () => {
  it.each([
    ['three adults', [seedAdult, seedAdult, seedAdult]],
    ['a baby and two eggs', [seedBaby, seedCarogotchi, seedCarogotchi]],
    ['three eggs', [seedCarogotchi, seedCarogotchi, seedCarogotchi]],
    // Nothing leaves so many: the limit is «three or more».
    ['four', [seedAdult, seedBaby, seedCarogotchi, seedAdult]],
  ])('E05-REQ-43: with %s at home it is home_full, and it goes on waiting', async (_, others) => {
    const { world, phoneOf } = await setUp();
    for (const seed of others) await seed(world.kid.id);
    const egg = await seedPendingEgg(world.kid.id);
    const phone = await phoneOf('kid');

    await expectRefusal(() => claimEgg(phone, egg.id), 'home_full');

    expect(await grantRow(egg.id)).toEqual(egg);
  });

  it('E05-REQ-42: those that rest take no place, nor do those of another', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    for (const seed of [seedAdult, seedCarogotchi]) await seed(kid.id);
    for (let count = 0; count < HOME_MAX; count += 1) {
      await seedResting(kid.id);
      await seedAdult(other.id);
    }
    const egg = await seedPendingEgg(kid.id);

    await success(await claimEgg(await phoneOf('kid'), egg.id), 201);
  });

  it('E05-REQ-42, E05-REQ-43: home_full until an adult goes to rest, and an egg takes its place', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const [adult] = [await seedAdult(kid.id), await seedAdult(kid.id), await seedBaby(kid.id)];
    const eggs = [await seedPendingEgg(kid.id), await seedPendingEgg(kid.id)] as const;
    const phone = await phoneOf('kid');
    await expectRefusal(() => claimEgg(phone, eggs[0].id), 'home_full');

    await success(await sendToRest(phone, adult.id));
    await success(await claimEgg(phone, eggs[0].id), 201);

    await expectRefusal(() => claimEgg(phone, eggs[1].id), 'home_full');
    await expectRefusal(() => bringHome(phone, adult.id), 'home_full');
  });

  it('E05-REQ-43: one that is home is already_claimed, also that of the adoption', async () => {
    const { egg, phone } = await waiting();
    await success(await claimEgg(phone, egg.id), 201);
    await adopted(await adopt(phone));
    const adoption = (await rows('grants')).find((row) => row.reason === 'adoption');

    for (const id of [egg.id, String(adoption?.id)]) {
      await expectRefusal(() => claimEgg(phone, id), 'already_claimed');
    }
  });

  it('E05-REQ-43: also when what came out of it rests or has grown', async () => {
    const { egg, phone } = await waiting();
    const pet = await petOfClaim(await claimEgg(phone, egg.id));
    await testEnv.DB.prepare(
      "UPDATE carogotchis SET stage = 'adult', name = 'Brote', hatched_at = ?, evolved_at = ? WHERE id = ?",
    )
      .bind(NOW, NOW, pet.id)
      .run();
    await success(await sendToRest(phone, pet.id));

    await expectRefusal(() => claimEgg(phone, egg.id), 'already_claimed');
  });

  it('E05-REQ-43: already_claimed goes before home_full, and both before the limit of the day', async () => {
    const { egg, kid, phone, clock } = await waiting();
    await success(await claimEgg(phone, egg.id), 201);
    await seedBaby(kid.id);
    const another = await seedPendingEgg(kid.id);
    await testEnv.DB.prepare('DELETE FROM daily_usage').run();
    await seedUsage(kid.id, DAILY_MAX, clock.now());

    await expectRefusal(() => claimEgg(phone, egg.id), 'already_claimed');
    await expectRefusal(() => claimEgg(phone, another.id), 'home_full');
  });
});

describe('the body, the receipt and the limit of the day', () => {
  /** Everything but what each request renews, for one that comes a day later. */
  async function game() {
    const { sessions: _, device_passes: __, ...rest } = await snapshotExceptRenewal();
    return rest;
  }

  it.each([
    ['nothing', {}],
    ['a `commandId` that is not one', { commandId: 'nope' }],
  ])('E05-REQ-42: with %s it is validation_failed', async (_, body) => {
    const { egg, phone } = await waiting();
    const before = await game();

    await expectInvalid(await phone.post(`/api/eggs/${egg.id}/claim`, body), ['commandId']);

    expect(await game()).toEqual(before);
  });

  it.each([
    ['a Species', { speciesId: SPECIES.id }],
    ['a Member', { memberId: AN_UNKNOWN_ID }],
    ['a name', { name: 'Brote' }],
  ])('E05-REQ-42: with %s too, it is validation_failed and saves nothing', async (_, extra) => {
    const { egg, phone } = await waiting();
    const before = await game();

    const sent = await phone.post(`/api/eggs/${egg.id}/claim`, {
      commandId: newCommandId(),
      ...extra,
    });

    await expectEnvelope(sent, 422, 'validation_failed');
    expect(await game()).toEqual(before);
  });

  it('E05-REQ-42: the receipt has the request, the 201 and the answer', async () => {
    const { egg, kid, phone, clock } = await waiting();
    const commandId = newCommandId();

    const { body } = await success(await claimEgg(phone, egg.id, commandId), 201);

    const [receipt, ...others] = await rows('command_receipts');
    expect(others).toEqual([]);
    expect(receipt).toMatchObject({
      member_id: kid.id,
      command_id: commandId,
      request_hash: await sha256(`egg.claim\n${egg.id}\n${JSON.stringify({ commandId })}`),
      status: 201,
      created_at: clock.now(),
    });
    expect(JSON.parse(String(receipt?.response))).toEqual(body);
  });

  it('E05-REQ-42: sent again, a day later and with the house full, it answers the saved 201', async () => {
    const { egg, kid, phone } = await waiting();
    const commandId = newCommandId();
    const first = await success(await claimEgg(phone, egg.id, commandId), 201);
    await seedBaby(kid.id);
    const before = await game();
    phone.app.clock.advance(DAY);

    expect(await answer(await claimEgg(phone, egg.id, commandId))).toEqual(first);

    expect(await game()).toEqual(before);
  });

  it('E05-REQ-42: its commandId for another egg, or another route, is not valid', async () => {
    const { egg, kid, phone } = await waiting();
    const commandId = newCommandId();
    await success(await claimEgg(phone, egg.id, commandId), 201);
    const another = await seedPendingEgg(kid.id);
    const adult = (await rows('carogotchis')).find((row) => row.stage === 'adult');
    const before = await game();

    await expectInvalid(await claimEgg(phone, another.id, commandId), ['commandId']);
    await expectInvalid(await sendToRest(phone, String(adult?.id), commandId), ['commandId']);

    expect(await game()).toEqual(before);
  });

  it('E05-REQ-43: a refusal saves no receipt, and the same request is judged again', async () => {
    const { egg, kid, phone } = await waiting();
    await seedCarogotchi(kid.id);
    const adult = await seedAdult(kid.id);
    const commandId = newCommandId();
    await expectRefusal(() => claimEgg(phone, egg.id, commandId), 'home_full');
    expect(await rows('command_receipts')).toEqual([]);
    expect(await rows('daily_usage')).toEqual([]);
    await success(await sendToRest(phone, adult.id));

    await success(await claimEgg(phone, egg.id, commandId), 201);
  });

  it('E05-REQ-44: the saved answer is not for a session that is over, a temporary PIN or one retired', async () => {
    const { egg, kid, phone, world } = await waiting();
    const commandId = newCommandId();
    await success(await claimEgg(phone, egg.id, commandId), 201);

    await update('members', kid.id, { pin_temporary: 1 });
    await expectEnvelope(await claimEgg(phone, egg.id, commandId), 403, 'forbidden');
    await update('members', kid.id, { pin_temporary: 0 });
    await retiredByAdmin(world, kid.id);
    await expectEnvelope(await claimEgg(phone, egg.id, commandId), 401, 'unauthenticated');
  });

  it('D-E05-21: the 400th command of the day is accepted and counted', async () => {
    const { egg, kid, phone, clock } = await waiting();
    await seedUsage(kid.id, DAILY_MAX - 1, clock.now());

    await success(await claimEgg(phone, egg.id), 201);

    expect((await usageOf(kid.id)).map(({ count }) => count)).toEqual([DAILY_MAX]);
  });

  it('D-E05-21: the next one is daily_limit_reached and saves nothing, until the next day', async () => {
    const { egg, kid, phone, clock } = await waiting();
    await seedUsage(kid.id, DAILY_MAX, clock.now());
    const before = await game();

    await expectEnvelope(await claimEgg(phone, egg.id), 409, 'daily_limit_reached');

    expect(await game()).toEqual(before);
    clock.advance(startOfClanDay(clanDay(clock.now() + DAY)) - clock.now());
    await success(await claimEgg(phone, egg.id), 201);
  });
});

describe('the eggs that wait, in the list (E05-REQ-41)', () => {
  it('E05-REQ-41: are those of the Member that wait, from the oldest to the newest', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const pet = await seedAdult(kid.id);
    await seedAdoptionGrant(kid.id, pet.id);
    const late = await seedPendingEgg(kid.id, { created_at: NOW - 1000, reason: 'evolve' });
    const early = await seedPendingEgg(kid.id, { created_at: NOW - 5000, content_id: RARE });
    const middle = await seedPendingEgg(kid.id, { created_at: NOW - 3000 });
    const hers = await seedPendingEgg(other.id);

    expect((await listed(await phoneOf('kid'))).pendingEggs).toEqual([
      { grantId: early.id, speciesId: RARE, reason: 'streak' },
      { grantId: middle.id, speciesId: SPECIES.id, reason: 'streak' },
      { grantId: late.id, speciesId: SPECIES.id, reason: 'evolve' },
    ]);
    expect((await listed(await phoneOf('other'))).pendingEggs).toMatchObject([
      { grantId: hers.id },
    ]);
    expect((await listed(await phoneOf('admin'))).pendingEggs).toEqual([]);
  });

  it('E05-REQ-41: those of the same instant go by their id, and there are 50 at most', async () => {
    const { world, phoneOf } = await setUp();
    const same = [];
    for (let count = 0; count < 51; count += 1) same.push(await seedPendingEgg(world.kid.id));
    const first = await seedPendingEgg(world.kid.id, { created_at: NOW - 1 });
    const phone = await phoneOf('kid');

    const { pendingEggs } = await listed(phone);

    const ids = same.map(({ id }) => id).sort();
    expect(pendingEggs.map(({ grantId }) => grantId)).toEqual([first.id, ...ids.slice(0, 49)]);
    // One that is left out can still come home.
    await success(await claimEgg(phone, String(ids[50])), 201);
  });

  it('E05-REQ-41: a reason that this version does not know is told as it is', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedPendingEgg(world.kid.id, { reason: 'friendship' });
    const phone = await phoneOf('kid');

    expect((await listed(phone)).pendingEggs).toMatchObject([{ reason: 'friendship' }]);
    await success(await claimEgg(phone, egg.id), 201);
  });

  it('E05-REQ-41: whoever looks at the Carogotchis of a Member learns nothing of them', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const egg = await seedPendingEgg(world.kid.id);

    for (const who of ['kid', 'tutor', 'admin', 'other'] as const) {
      const response = await listPetsOf(await phoneOf(who), world.kid.id);
      const text = await response.clone().text();
      expect(text, who).not.toContain(egg.id);
      expect(text, who).not.toContain('pendingEggs');
      expect((await expectOk(response, memberCarogotchisSchema)).carogotchis).toHaveLength(1);
    }
  });
});
