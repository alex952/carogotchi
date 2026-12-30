/** `GET /api/carogotchis` and `POST /api/carogotchis/adopt`. */
import { clan } from '@caromagotchi/content/data';
import { meSchema } from '@caromagotchi/contracts/auth';
import {
  adoptRequestSchema,
  careResponseSchema,
  myCarogotchisSchema,
} from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  adopted,
  answer,
  expectStateChanged,
  gameRows,
  kidAtHome,
  listed,
  success,
  usageOf,
} from '../support/adoption';
import { newBrowser } from '../support/browser';
import {
  adopt,
  facts,
  listMine,
  SPECIES,
  seedAdoptionGrant,
  seedCarogotchi,
} from '../support/carogotchis';
import { TEST_NOW, TestSeed } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, snapshot, snapshotExceptRenewal } from '../support/inspect';
import { clanDay, startOfClanDay } from '../support/seams';
import { expectOk, withSession } from '../support/world';

beforeEach(resetDatabase);

const MINUTE = 60_000;
const UUID = /^[0-9a-f-]{36}$/;

describe('listing my Carogotchis', () => {
  it('E02-REQ-36: answers that a Member without one can adopt', async () => {
    const { phone, kid } = await kidAtHome();

    const found = await success(await listMine(phone));

    expect(found.body).toEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      canAdopt: true,
      carogotchis: [],
      homeMax: clan.homeMax,
      pendingEggs: [],
    });
  });

  it('INV-10: an adoption from the screen of another profile is forbidden and saves nothing', async () => {
    const { phone, world } = await kidAtHome();
    const before = await gameRows();

    // The session of the browser is of the kid; the screen still shows somebody else.
    for (const shown of [world.admin.id, world.other.id, crypto.randomUUID()]) {
      await expectEnvelope(await adopt(phone, crypto.randomUUID(), shown), 403, 'forbidden');
    }

    expect(await gameRows()).toEqual(before);
    expect((await listed(phone)).canAdopt).toBe(true);
  });

  it('E02-REQ-36: writes nothing but the renewal of the session and the pass', async () => {
    const { phone, kid } = await kidAtHome();
    await seedCarogotchi(kid.id, { stage: 'baby' });
    phone.app.clock.advance(3 * 24 * 60 * MINUTE);
    const before = await snapshotExceptRenewal();

    await listed(phone);
    await listed(phone);

    const after = await snapshotExceptRenewal();
    // Step 7 also moves the instants of last use.
    for (const table of ['sessions', 'device_passes', 'device_pass_members']) {
      delete before[table];
      delete after[table];
    }
    expect(after).toEqual(before);
  });

  it('E02-REQ-36: with X-Refresh: auto writes nothing at all', async () => {
    const { phone, kid } = await kidAtHome();
    await seedCarogotchi(kid.id, { stage: 'baby' });
    phone.app.clock.advance(60 * MINUTE);
    const before = await snapshot();

    expect((await listMine(phone, { 'x-refresh': 'auto' })).status).toBe(200);

    expect(await snapshot()).toEqual(before);
  });

  it('E02-REQ-36: shows the state as it is now, with its version, and keeps the stored one', async () => {
    const { phone, kid } = await kidAtHome();
    const baby = await seedCarogotchi(kid.id, { stage: 'baby', version: 4 });
    phone.app.clock.advance(60 * MINUTE);
    const rates = SPECIES.stages.baby.awake;

    const { serverNow, carogotchis } = await listed(phone);

    expect(serverNow).toBe(TEST_NOW + 60 * MINUTE);
    expect(carogotchis).toHaveLength(1);
    expect(carogotchis[0]).toMatchObject({
      id: baby.id,
      ownerId: kid.id,
      speciesId: SPECIES.id,
      stage: 'baby',
      name: 'Brote',
      version: 4,
      egg: null,
      stats: {
        food: SPECIES.hatch.food - 60 * rates.food,
        hygiene: SPECIES.hatch.hygiene - 60 * rates.hygiene,
        happiness: SPECIES.hatch.happiness - 60 * rates.happiness,
        energy: SPECIES.hatch.energy - 60 * rates.energy,
      },
    });
    expect(await rowById('carogotchis', baby.id)).toMatchObject({
      food: SPECIES.hatch.food,
      last_updated_at: TEST_NOW,
      version: 4,
    });
  });

  it('E02-REQ-36, E02-REQ-54: shows an egg with its meter and what can be done with it', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id, { warmth: 2 });
    await seedAdoptionGrant(kid.id, egg.id);

    const { canAdopt, carogotchis } = await listed(phone);

    expect(canAdopt).toBe(false);
    expect(carogotchis[0]).toMatchObject({
      name: null,
      stage: 'egg',
      egg: { warmth: 2, warmthToHatch: SPECIES.egg.warmthToHatch },
      hatchReady: false,
      evolveReady: false,
      asleep: false,
      wellbeing: 'well',
      actions: {
        warm: 'ok',
        feed: 'egg',
        clean: 'egg',
        play: 'egg',
        sleep: 'egg',
        wake: 'egg',
        heal: 'egg',
      },
    });
  });

  it('E02-REQ-36: orders from the oldest to the newest, and by id at the same instant', async () => {
    const { phone, kid } = await kidAtHome();
    const newest = await seedCarogotchi(kid.id, { created_at: TEST_NOW });
    const oldest = await seedCarogotchi(kid.id, { created_at: TEST_NOW - 2000 });
    const twins = [
      await seedCarogotchi(kid.id, { created_at: TEST_NOW - 1000 }),
      await seedCarogotchi(kid.id, { created_at: TEST_NOW - 1000 }),
    ];

    const { carogotchis } = await listed(phone);

    const middle = twins.map(({ id }) => id).sort();
    expect(carogotchis.map(({ id }) => id)).toEqual([oldest.id, ...middle, newest.id]);
  });

  it('E02-REQ-36, E02-REQ-51: answers only those of the Member who asks', async () => {
    const { phone, world } = await kidAtHome();
    await seedCarogotchi(world.admin.id);
    await seedCarogotchi(world.other.id);

    expect((await listed(phone)).carogotchis).toEqual([]);
  });

  it('E02-REQ-36: the adoption grant, not the list, says whether the Member can adopt', async () => {
    const { phone, kid } = await kidAtHome();
    await seedCarogotchi(kid.id);
    expect((await listed(phone)).canAdopt).toBe(true);
  });
});

describe('adopting', () => {
  it('E02-REQ-37: answers 201 with a cold egg without a name', async () => {
    const { phone, kid } = await kidAtHome();

    const { serverNow, carogotchi } = await adopted(await adopt(phone));

    expect(serverNow).toBe(TEST_NOW);
    expect(carogotchi).toMatchObject({
      ownerId: kid.id,
      speciesId: SPECIES.id,
      stage: 'egg',
      name: null,
      egg: { warmth: 0, warmthToHatch: SPECIES.egg.warmthToHatch },
      hatchReady: false,
      evolveReady: false,
      asleep: false,
      wellbeing: 'well',
      stats: SPECIES.hatch,
      version: 1,
      actions: { warm: 'ok', feed: 'egg' },
    });
    expect(carogotchi.id).toMatch(UUID);
  });

  it('E02-REQ-37: stores the egg, the delivered grant and one more version of the Member', async () => {
    const { phone, kid } = await kidAtHome();

    const { carogotchi } = await adopted(await adopt(phone));

    expect(await rows('carogotchis')).toEqual([
      {
        id: carogotchi.id,
        member_id: kid.id,
        species_id: SPECIES.id,
        name: null,
        stage: 'egg',
        warmth: 0,
        last_warmed_at: null,
        ...SPECIES.hatch,
        asleep: 0,
        wellbeing: 'well',
        sad_since: null,
        growth_minutes: 0,
        last_updated_at: TEST_NOW,
        created_at: TEST_NOW,
        hatched_at: null,
        evolved_at: null,
        resting: 0,
        rested_at: null,
        sick_help_count: 0,
        version: 1,
      },
    ]);
    expect(await rows('grants')).toEqual([
      {
        id: expect.any(String),
        grant_key: `adoption:${kid.id}`,
        member_id: kid.id,
        kind: 'egg',
        content_id: SPECIES.id,
        reason: 'adoption',
        status: 'delivered',
        carogotchi_id: carogotchi.id,
        clan_day: clanDay(TEST_NOW),
        created_at: TEST_NOW,
        delivered_at: TEST_NOW,
        version: expect.any(Number),
      },
    ]);
    expect((await rowById('members', kid.id))?.version).toBe(kid.version + 1);
  });

  it('E02-REQ-31, E02-REQ-37: leaves egg.granted and then carogotchi.adopted, with ids only', async () => {
    const { phone, kid, world } = await kidAtHome();

    const { carogotchi } = await adopted(await adopt(phone));

    const common = {
      seq: expect.any(Number),
      id: expect.stringMatching(UUID),
      actor_member_id: kid.id,
      actor_family_id: world.familyA.id,
      carogotchi_id: carogotchi.id,
      other_carogotchi_id: null,
      owner_member_id: kid.id,
      owner_family_id: world.familyA.id,
      clan_day: clanDay(TEST_NOW),
      occurred_at: TEST_NOW,
      recorded_at: TEST_NOW,
    };
    expect(await facts()).toEqual([
      {
        ...common,
        type: 'egg.granted',
        origin: SPECIES.origin,
        payload: { speciesId: SPECIES.id, reason: 'adoption' },
      },
      { ...common, type: 'carogotchi.adopted', origin: null, payload: {} },
    ]);
  });

  it('E02-REQ-136: adds one use of the Clan day to the Member', async () => {
    const { phone, kid } = await kidAtHome();

    await adopted(await adopt(phone));

    expect(await usageOf(kid.id)).toEqual([
      { member_id: kid.id, usage_type: 'command', clan_day: clanDay(TEST_NOW), count: 1 },
    ]);
  });

  it('E02-REQ-136: counts in the Clan day of the request, not in the UTC one', async () => {
    const { phone, kid } = await kidAtHome();
    const tomorrow = '2026-01-16';
    phone.app.clock.advance(startOfClanDay(tomorrow) - TEST_NOW);

    await adopted(await adopt(phone));

    expect((await usageOf(kid.id)).map((row) => row.clan_day)).toEqual([tomorrow]);
    expect((await facts()).map((fact) => (fact as { clan_day?: string }).clan_day)).toEqual([
      tomorrow,
      tomorrow,
    ]);
  });

  it('E02-REQ-37, E02-REQ-49: leaves Me as it was, and the list shows the egg', async () => {
    const { phone } = await kidAtHome();
    const before = await answer(await phone.get('/api/me'));

    const { carogotchi } = await adopted(await adopt(phone));

    expect(await answer(await phone.get('/api/me'))).toEqual(before);
    await expectOk(await phone.get('/api/me'), meSchema);
    const list = await listed(phone);
    expect(list.canAdopt).toBe(false);
    expect(list.carogotchis).toEqual([carogotchi]);
  });

  it.each(['admin', 'other'] as const)(
    'E02-REQ-37: %s adopts an egg of their own, beside that of another Member',
    async (who) => {
      const { phone, world, kid } = await kidAtHome();
      await adopted(await adopt(phone));
      const second = newBrowser();
      const code = who === 'admin' ? world.codeA : world.codeB;
      await withSession(second, world[who], code.id);

      const { carogotchi } = await adopted(await adopt(second));

      expect(carogotchi.ownerId).toBe(world[who].id);
      expect((await rows('grants')).map((row) => row.member_id).sort()).toEqual(
        [kid.id, world[who].id].sort(),
      );
    },
  );

  it('E02-REQ-38: a second adoption answers already_adopted and saves nothing', async () => {
    const { phone } = await kidAtHome();
    await adopted(await adopt(phone));
    const before = await gameRows();

    await expectStateChanged(await adopt(phone), 'already_adopted');

    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-38: it is the grant that counts, also without a Carogotchi', async () => {
    const { phone, kid, world } = await kidAtHome();
    const egg = await seedCarogotchi(world.other.id);
    await seedAdoptionGrant(kid.id, egg.id);

    await expectStateChanged(await adopt(phone), 'already_adopted');

    expect(await rows('carogotchis')).toHaveLength(1);
  });

  it.each([0, 1, 7, 4_294_967_295])(
    'E02-REQ-39: chooses the Species among the adoptable ones with the seed %i',
    async (value) => {
      const seed = new TestSeed();
      seed.value = value;
      const { phone } = await kidAtHome({ seed });
      const ids = clan.adoptionSpeciesIds;

      const { carogotchi } = await adopted(await adopt(phone));

      expect(carogotchi.speciesId).toBe(ids[value % ids.length]);
    },
  );

  it('E02-REQ-39: reads the seed once per request', async () => {
    class Counted extends TestSeed {
      reads = 0;
      override next() {
        this.reads += 1;
        return super.next();
      }
    }
    const seed = new Counted();
    const { phone } = await kidAtHome({ seed });

    await adopted(await adopt(phone));

    expect(seed.reads).toBe(1);
  });
});

describe('the contracts of the answers', () => {
  it('E02-REQ-49: ignore keys that they do not know, and requests do not', async () => {
    const { phone, kid } = await kidAtHome();
    const { carogotchi } = await adopted(await adopt(phone));
    const grown = { serverNow: TEST_NOW, carogotchi: { ...carogotchi, later: 1 }, later: 1 };

    expect(
      myCarogotchisSchema.safeParse({
        ...grown,
        memberId: kid.id,
        canAdopt: false,
        carogotchis: [grown.carogotchi],
        homeMax: 3,
        pendingEggs: [],
      }).success,
    ).toBe(true);
    expect(careResponseSchema.safeParse({ ...grown, transitions: [] }).success).toBe(true);
    expect(
      adoptRequestSchema.safeParse({ commandId: crypto.randomUUID(), memberId: kid.id, later: 1 })
        .success,
    ).toBe(false);
  });
});
