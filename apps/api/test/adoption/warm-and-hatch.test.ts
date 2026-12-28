/** «Calor» and the birth: `POST /api/carogotchis/{id}/care` and `…/hatch`. */
import { careActionSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  adopted,
  cared,
  expectStateChanged,
  gameRows,
  hatched,
  kidAtHome,
  listed,
  success,
  usageOf,
} from '../support/adoption';
import {
  adopt,
  facts,
  hatch,
  SPECIES,
  seedCarogotchi,
  seedItemGrants,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { expectEnvelope } from '../support/envelope';
import { rowById, snapshotExceptRenewal } from '../support/inspect';
import { clanDay, startOfClanDay } from '../support/seams';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const MINUTE = 60_000;
const FULL = SPECIES.egg.warmthToHatch;
const UUID = /^[0-9a-f-]{36}$/;

/** A fact of the kid about one of their Carogotchis. */
const factOf = (
  context: Awaited<ReturnType<typeof kidAtHome>>,
  carogotchiId: string,
  type: string,
  payload: object,
  at = TEST_NOW,
  origin: string | null = null,
) => ({
  seq: expect.any(Number),
  id: expect.stringMatching(UUID),
  type,
  actor_member_id: context.kid.id,
  actor_family_id: context.world.familyA.id,
  carogotchi_id: carogotchiId,
  other_carogotchi_id: null,
  owner_member_id: context.kid.id,
  owner_family_id: context.world.familyA.id,
  origin,
  clan_day: clanDay(at),
  occurred_at: at,
  recorded_at: at,
  payload,
});

describe('warming an egg', () => {
  it('E02-REQ-40: adds one to the warmth and keeps the instant', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    phone.app.clock.advance(90_000);

    const body = await cared(await takeCare(phone, egg.id));

    expect(body.serverNow).toBe(TEST_NOW + 90_000);
    expect(body.transitions).toEqual([]);
    expect(body.carogotchi).toMatchObject({
      egg: { warmth: 1 },
      hatchReady: false,
      version: 2,
      actions: { warm: 'ok' },
    });
    expect(await rowById('carogotchis', egg.id)).toMatchObject({
      warmth: 1,
      last_warmed_at: TEST_NOW + 90_000,
      version: 2,
      stage: 'egg',
    });
  });

  it('E02-REQ-40, E02-REQ-41, E02-REQ-45: five warms fill the meter, and a sixth is not_needed', async () => {
    const context = await kidAtHome();
    const { phone, kid } = context;
    const { carogotchi } = await adopted(await adopt(phone));
    await seedItemGrants(kid.id, carogotchi.id);

    for (let warmth = 1; warmth <= FULL; warmth += 1) {
      const body = await cared(await takeCare(phone, carogotchi.id));
      expect(body.carogotchi).toMatchObject({
        egg: { warmth },
        hatchReady: warmth === FULL,
        version: warmth + 1,
        actions: { warm: warmth === FULL ? 'not_needed' : 'ok', feed: 'egg' },
      });
    }
    const before = await gameRows();
    await expectStateChanged(await takeCare(phone, carogotchi.id), 'not_needed');

    expect(await gameRows()).toEqual(before);
    expect((await listed(phone)).carogotchis[0]).toMatchObject({
      hatchReady: true,
      egg: { warmth: FULL },
    });
    expect((await facts()).slice(2)).toEqual(
      Array.from({ length: FULL }, () =>
        factOf(context, carogotchi.id, 'care.performed', { action: 'warm' }),
      ),
    );
    // The adoption and one for each warm.
    expect((await usageOf(kid.id))[0]?.count).toBe(1 + FULL);
  });

  it.each(careActionSchema.options.filter((action) => action !== 'warm'))(
    'E02-REQ-40: «%s» on an egg answers egg and saves nothing',
    async (action) => {
      const { phone, kid } = await kidAtHome();
      const egg = await seedCarogotchi(kid.id);
      const before = await gameRows();

      await expectStateChanged(await takeCare(phone, egg.id, action), 'egg');

      expect(await gameRows()).toEqual(before);
    },
  );

  it('E02-REQ-44: warm on a Carogotchi that has been born answers not_egg', async () => {
    const { phone, kid } = await kidAtHome();
    const baby = await seedCarogotchi(kid.id, { stage: 'baby' });

    await expectStateChanged(await takeCare(phone, baby.id), 'not_egg');
  });

  it.each(['cuddle', '', undefined, 1])(
    'E02-REQ-40: the action %j is not valid',
    async (action) => {
      const { phone, kid } = await kidAtHome();
      const egg = await seedCarogotchi(kid.id);

      const response = await phone.post(`/api/carogotchis/${egg.id}/care`, {
        commandId: crypto.randomUUID(),
        action,
      });

      await expectInvalid(response, ['action']);
    },
  );

  it('E02-REQ-31: a command never dates a fact before what the Carogotchi has lived', async () => {
    const { phone, kid } = await kidAtHome();
    const tomorrow = startOfClanDay('2026-01-16');
    const egg = await seedCarogotchi(kid.id, { last_updated_at: tomorrow + MINUTE });
    phone.app.clock.advance(tomorrow - MINUTE - TEST_NOW);

    await cared(await takeCare(phone, egg.id));

    expect(await facts()).toMatchObject([
      {
        occurred_at: tomorrow + MINUTE,
        recorded_at: tomorrow - MINUTE,
        clan_day: '2026-01-16',
      },
    ]);
    // The use is of the Clan day of the request.
    expect((await usageOf(kid.id))[0]?.clan_day).toBe('2026-01-15');
    expect((await rowById('carogotchis', egg.id))?.last_updated_at).toBe(tomorrow + MINUTE);
  });
});

describe('the birth', () => {
  it('E02-REQ-42: a ready egg becomes an awake and well baby with the name', async () => {
    const context = await kidAtHome();
    const { phone, kid } = context;
    const egg = await seedReadyEgg(kid.id);
    phone.app.clock.advance(3 * MINUTE);
    const now = TEST_NOW + 3 * MINUTE;

    const body = await hatched(await hatch(phone, egg.id, 'Brote'));

    const stats = { food: 4320, hygiene: 5760, happiness: 5760, energy: 7200 };
    expect(body.serverNow).toBe(now);
    expect(body.carogotchi).toMatchObject({
      id: egg.id,
      stage: 'baby',
      name: 'Brote',
      asleep: false,
      wellbeing: 'well',
      stats,
      meters: { food: 3, hygiene: 4, happiness: 4, energy: 5 },
      egg: null,
      hatchReady: false,
      evolveReady: false,
      version: 2,
      actions: { warm: 'not_egg' },
    });
    expect(await rowById('carogotchis', egg.id)).toMatchObject({
      stage: 'baby',
      name: 'Brote',
      ...stats,
      asleep: 0,
      wellbeing: 'well',
      sad_since: null,
      growth_minutes: 0,
      warmth: FULL,
      last_updated_at: now,
      created_at: TEST_NOW,
      hatched_at: now,
      evolved_at: null,
      version: 2,
    });
    expect(await facts()).toEqual([
      factOf(context, egg.id, 'carogotchi.hatched', { speciesId: SPECIES.id }, now, SPECIES.origin),
    ]);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
    expect((await listed(phone)).carogotchis).toMatchObject([{ stage: 'baby', name: 'Brote' }]);
  });

  it.each([
    ['one character', 'A', 'A'],
    ['twelve characters', 'Brotecillo12', 'Brotecillo12'],
    ['twelve letters with accents', 'Ñéíóúüáàèìòù', 'Ñéíóúüáàèìòù'],
    ['spaces around and doubled', '  Brote   Azul ', 'Brote Azul'],
    ['a decomposed accent', 'Jose\u0301', 'Jos\u00e9'],
    ['a typographic apostrophe', 'Bro\u2019te', "Bro'te"],
    ['a hyphen and figures', 'Brote-2', 'Brote-2'],
    ['more than twelve before trimming', '    Brote    ', 'Brote'],
  ])('E02-REQ-42, E02-REQ-43: accepts %s and stores it normalised', async (_n, sent, stored) => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);

    const found = await success(await hatch(phone, egg.id, sent));

    expect((found.body.carogotchi as { name: string }).name).toBe(stored);
    expect((await rowById('carogotchis', egg.id))?.name).toBe(stored);
  });

  it.each([
    ['nothing', ''],
    ['only spaces', '    '],
    ['13 characters', 'Brotecillo123'],
    ['a sign that is not allowed', 'Brote!'],
    ['an underscore', 'Bro_te'],
    ['a line break', 'Bro\nte'],
    ['an emoji', 'Brote \u{1F331}'],
    ['an invisible letter', '\u3164'],
    ['markup', '<b>B</b>'],
    ['a number', 7],
    ['null', null],
    ['no name at all', undefined],
  ])('E02-REQ-43: refuses %s without changing anything', async (_case, name) => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    const before = await snapshotExceptRenewal();

    const response = await phone.post(`/api/carogotchis/${egg.id}/hatch`, {
      commandId: crypto.randomUUID(),
      name,
    });

    await expectInvalid(response, ['name']);
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it.each([
    ['a cold egg', 0],
    ['an egg with one segment left', FULL - 1],
  ])('E02-REQ-44: %s is not_ready', async (_name, warmth) => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id, { warmth });
    const before = await gameRows();

    await expectStateChanged(await hatch(phone, egg.id), 'not_ready');

    expect(await gameRows()).toEqual(before);
  });

  it.each(['baby', 'adult'] as const)('E02-REQ-44: a %s is not_egg', async (stage) => {
    const { phone, kid } = await kidAtHome();
    const born = await seedCarogotchi(kid.id, { stage });
    const before = await gameRows();

    await expectStateChanged(await hatch(phone, born.id, 'Otro'), 'not_egg');

    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-44: a second birth, with another commandId, is not_egg and keeps the first name', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    await hatched(await hatch(phone, egg.id, 'Brote'));

    await expectStateChanged(await hatch(phone, egg.id, 'Otro'), 'not_egg');

    expect((await rowById('carogotchis', egg.id))?.name).toBe('Brote');
  });

  it('E02-REQ-42: an extra key is refused', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);

    const response = await phone.post(`/api/carogotchis/${egg.id}/hatch`, {
      commandId: crypto.randomUUID(),
      name: 'Brote',
      food: 7200,
    });

    await expectEnvelope(response, 422, 'validation_failed');
    expect((await rowById('carogotchis', egg.id))?.stage).toBe('egg');
  });
});

describe('the commandId', () => {
  it.each([
    ['adopt', '/api/carogotchis/adopt', { memberId: AN_UNKNOWN_ID }],
    ['care', '/api/carogotchis/:id/care', { action: 'warm' }],
    ['hatch', '/api/carogotchis/:id/hatch', { name: 'Brote' }],
  ])('E02-REQ-32: «%s» needs one, and it is a UUID', async (_name, path, rest) => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);

    for (const commandId of [undefined, 'not-a-uuid', 7]) {
      const response = await phone.post(path.replace(':id', egg.id), { commandId, ...rest });
      await expectInvalid(response, ['commandId']);
    }
  });
});
