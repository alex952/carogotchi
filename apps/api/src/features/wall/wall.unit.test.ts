import type { ActivityType } from '@caromagotchi/contracts/activity';
import {
  SICK_TYPE,
  WALL_PAGE,
  type WallEntry,
  type WallResponse,
} from '@caromagotchi/contracts/wall';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { success } from '../../../test/support/adoption';
import { type Browser, newBrowser } from '../../../test/support/browser';
import { watched } from '../../../test/support/carodex';
import {
  adopt,
  bringHome,
  EMPTY,
  evolve,
  FULL,
  facts,
  hatch,
  renamePet,
  SPECIES,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedMany,
  seedReadyEgg,
  seedResting,
  sendToRest,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { dated, seedFriendship, sendDate } from '../../../test/support/friendship';
import { snapshot, update } from '../../../test/support/inspect';
import { seedStack } from '../../../test/support/items';
import { seedNeglectedPet } from '../../../test/support/metrics';
import { retiredByAdmin } from '../../../test/support/retirement';
import {
  helped,
  pagePath,
  personOf,
  sendEmote,
  sendGift,
  sendHelp,
  told,
  visited,
} from '../../../test/support/social';
import { hookedStore } from '../../../test/support/store-hooks';
import {
  everyPage,
  seedDateWithEggs,
  seedWallFact,
  WALL,
  wallOf,
} from '../../../test/support/wall';
import { AN_UNKNOWN_ID } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { SqlValue, Store } from '../../store/store';
import { sickInstantOf } from './wall';

// What the Muro answers, its pages, its races and its queries. The acceptance tests are in `test/wall`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const MINUTE = 60_000;
const DAY = 86_400_000;
const TODAY = '2026-01-15';
const AUTO = { 'x-refresh': 'auto' };

type Pet = Awaited<ReturnType<typeof seedCarogotchi>>;

const petOf = ({ id, name, species_id: speciesId, stage }: Pet) => ({ id, name, speciesId, stage });
const idsOf = (entries: readonly WallEntry[]) => entries.map(({ id }) => id);
const typesOf = (entries: readonly WallEntry[]) => entries.map(({ type }) => type);
const everyId = async (phone: Browser, scope: 'family' | 'clan' = 'clan') =>
  idsOf((await everyPage(phone, scope)).flat());
const sicknessId = (pet: { id: string }, at: number) => `${SICK_TYPE}:${pet.id}:${at}`;
const newestFirst = (one: { at: number; id: string }, other: { at: number; id: string }) =>
  other.at - one.at || (one.id < other.id ? 1 : -1);

/** Those with `count` facts of a help of the kid to `other`, a minute apart. */
async function helpsOf(world: Awaited<ReturnType<typeof setUp>>['world'], count: number) {
  const pet = await seedBaby(world.other.id);
  const seeded = [];
  for (let ago = 0; ago < count; ago += 1) {
    const at = TEST_NOW - ago * MINUTE;
    seeded.push(
      await seedWallFact('interaction.help', { actor: world.kid, owner: world.other, pet, at }),
    );
  }
  return { pet, seeded };
}

describe('an entry', () => {
  it('R264 to R267, R319: each type whole, and nothing more', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const own = await seedAdult(kid.id, { name: 'Musgo' });
    const pet = await seedBaby(other.id, { name: 'Brisa' });
    const at = (ago: number) => ({ at: TEST_NOW - ago * MINUTE });
    const theirs = { actor: kid, owner: other, pet };
    const seeded = [
      await seedWallFact('visit.made', { ...theirs, ...at(0) }),
      await seedWallFact('interaction.help', { ...theirs, ...at(1) }),
      await seedWallFact('interaction.gift', { ...theirs, ...at(2) }),
      await seedWallFact('interaction.emote', { ...theirs, ...at(3) }),
      await seedWallFact('interaction.date', { ...theirs, other: own, ...at(4) }),
      await seedWallFact('carogotchi.hatched', { actor: other, pet, ...at(5) }),
      await seedWallFact('carogotchi.evolved', { actor: kid, pet: own, ...at(6) }),
      await seedWallFact('egg.granted', { actor: other, pet, ...at(7) }),
      await seedWallFact('egg.granted', { actor: kid, ...at(8) }),
      await seedWallFact('egg.granted', {
        ...theirs,
        pet: undefined,
        origin: 'friendship',
        ...at(9),
      }),
      await seedWallFact('carogotchi.hatched', {
        actor: other,
        pet,
        origin: 'friendship',
        ...at(10),
      }),
    ];
    const noa = personOf(kid);
    const iris = personOf(other);
    const brisa = petOf(pet);
    const social = { actor: noa, carogotchi: brisa, other: null, owner: iris, visitable: true };
    const { id: speciesId } = SPECIES;

    const read = await wallOf(await phoneOf('kid'), { scope: 'clan' });

    expect(read).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      today: TODAY,
      entries: [
        { ...social, detail: {} },
        { ...social, detail: { kind: 'feed' } },
        { ...social, detail: {} },
        { ...social, detail: { emoteId: 'hola' } },
        { ...social, other: petOf(own), detail: { level: 0 } },
        { ...social, actor: iris, detail: { origin: 'normal' } },
        { ...social, actor: noa, owner: noa, carogotchi: petOf(own), detail: {}, visitable: false },
        { ...social, actor: iris, detail: { origin: 'normal', speciesId } },
        {
          ...social,
          owner: noa,
          carogotchi: null,
          detail: { origin: 'normal', speciesId },
          visitable: false,
        },
        {
          ...social,
          actor: null,
          carogotchi: null,
          detail: { origin: 'friendship', speciesId },
          visitable: false,
        },
        { ...social, actor: iris, detail: { origin: 'friendship' } },
      ].map((entry, index) => ({
        id: seeded[index]?.id,
        type: seeded[index]?.type,
        clanDay: TODAY,
        ...entry,
      })),
      nextCursor: null,
    });
    expect(JSON.stringify(read)).not.toMatch(
      /tirita|itemId|applied|points|occurredAt|recordedAt|seq/,
    );
  });

  it('R268: has neither the types that are left out nor one that nobody knows', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const pet = await seedBaby(kid.id);
    const left = [
      'care.performed',
      'carogotchi.adopted',
      'carogotchi.became_sad',
      'carogotchi.recovered',
      'friendship.level_up',
      'item.granted',
      'item.used',
    ] as const satisfies readonly ActivityType[];
    for (const type of left) await seedWallFact(type, { actor: kid, owner: other, pet });
    await seedWallFact('carogotchi.flew' as ActivityType, { actor: kid, pet, payload: {} });
    // Saved, of one that is well.
    await seedWallFact(SICK_TYPE, { owner: kid, pet });

    for (const scope of ['family', 'clan'] as const) {
      expect((await wallOf(await phoneOf('kid'), { scope })).entries).toEqual([]);
    }
  });

  it('R268: goes out without what a payload that cannot be read would have said', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const pet = await seedBaby(other.id);
    const seed = { actor: kid, owner: other, pet };
    const unread = [
      await seedWallFact('interaction.help', { ...seed, payload: { kind: 3 } }),
      await seedWallFact('interaction.date', { ...seed, payload: { level: -1 } }),
      await seedWallFact('interaction.emote', { ...seed, payload: null }),
      await seedWallFact('visit.made', { ...seed, payload: 'nothing' }),
      await seedWallFact('interaction.gift', { ...seed, payload: [] }),
    ];
    const egg = await seedWallFact('egg.granted', { ...seed, payload: { speciesId: '' } });
    const broken = await seedWallFact('interaction.help', seed);
    await testEnv.DB.prepare(
      `INSERT INTO activity SELECT seq + 1, ?, type, actor_member_id, actor_family_id, carogotchi_id,
         other_carogotchi_id, owner_member_id, owner_family_id, origin, clan_day, occurred_at,
         recorded_at, '{not json' FROM activity WHERE id = ?`,
    )
      .bind(AN_UNKNOWN_ID, broken.id)
      .run();

    const { entries } = await wallOf(await phoneOf('kid'), { scope: 'clan' });

    const details = Object.fromEntries(entries.map(({ id, detail }) => [id, detail]));
    expect(details).toStrictEqual({
      ...Object.fromEntries(unread.map(({ id }) => [id, {}])),
      [egg.id]: { origin: 'normal' },
      [broken.id]: { kind: 'feed' },
      [AN_UNKNOWN_ID]: {},
    });
  });

  it('R267: is what the real commands leave, once each', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, other } = world;
    const pet = await seedBaby(other.id, { ...EMPTY, name: 'Brisa' });
    const own = await seedBaby(kid.id, { ...FULL, name: 'Musgo' });
    const egg = await seedReadyEgg(other.id);
    const grown = await seedGrownBaby(other.id, { name: 'Trébol' });
    await seedStack(kid.id, 'pelota', 1);
    await seedFriendship(own, pet, 19);
    const phone = await phoneOf('kid');
    await visited(phone, pet.id);
    await helped(await sendHelp(phone, pet.id, 'clean'));
    await success(await sendGift(phone, pet.id, 'pelota'));
    await success(await sendEmote(phone, pet.id, 'risa'));
    await dated(await sendDate(phone, pet.id, own.id));
    await success(await hatch(await phoneOf('other'), egg.id, 'Nube'));
    await success(await evolve(await phoneOf('other'), grown.id));
    await success(await adopt(await phoneOf('tutor')), 201);
    const saved = await facts();

    const { entries } = await wallOf(await phoneOf('tutor'), { scope: 'clan' });

    const eggsOfDate = entries.filter(({ detail }) => detail.origin === 'friendship');
    expect(typesOf(entries).sort()).toEqual(
      [
        'visit.made',
        'interaction.help',
        'interaction.gift',
        'interaction.emote',
        'interaction.date',
        'carogotchi.hatched',
        'carogotchi.evolved',
        'egg.granted',
        'egg.granted',
        'egg.granted',
      ].sort(),
    );
    expect(eggsOfDate.map(({ owner }) => owner?.id).sort()).toEqual([kid.id, other.id].sort());
    for (const one of eggsOfDate)
      expect([one.actor, one.carogotchi, one.other]).toEqual([null, null, null]);
    const date = entries.find(({ type }) => type === 'interaction.date');
    expect([date?.carogotchi?.name, date?.other?.name]).toEqual(['Brisa', 'Musgo']);
    const adoption = entries.find(({ actor, type }) => type === 'egg.granted' && actor);
    expect(adoption?.actor?.id).toBe(tutor.id);
    expect(adoption?.carogotchi).toMatchObject({ name: null, stage: 'egg' });
    expect(
      entries.every(({ id }) => saved.some((fact) => (fact as { id?: unknown }).id === id)),
    ).toBe(true);
  });
});

describe('the pages', () => {
  it.each([
    [0, [0]],
    [WALL_PAGE, [20]],
    [WALL_PAGE + 1, [20, 1]],
    [41, [20, 20, 1]],
  ])(
    'R270, R271: %i entries are pages of %j, each once, in both segments',
    async (count, sizes) => {
      const { world, phoneOf } = await setUp();
      const { seeded } = await helpsOf(world, count);
      const phone = await phoneOf('kid');

      for (const scope of ['family', 'clan'] as const) {
        const pages = await everyPage(phone, scope);
        expect(pages.map((page) => page.length)).toEqual(sizes);
        expect(idsOf(pages.flat())).toEqual(seeded.map(({ id }) => id));
      }
    },
  );

  it('R270: ties go by id, by code unit, also at the cut and whatever their `seq`', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const pet = await seedBaby(other.id);
    const names = ['a', 'B', 'c', 'D', '-', '0', 'Z', 'z', '_', '9'];
    const ids = names.flatMap((name) => [`${name}1`, `${name}2`, `${name}10`]);
    for (const id of ids) {
      await seedWallFact('interaction.help', { actor: kid, owner: other, pet, id });
    }
    const expected = [...ids].sort((one, two) => (one < two ? 1 : -1));

    expect(await everyId(await phoneOf('kid'), 'clan')).toEqual(expected);
    expect(await everyId(await phoneOf('kid'), 'family')).toEqual(expected);
  });

  it('R270: a date with eggs leaves three, in the same order in both segments', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor } = world;
    const [own, pet] = [await seedBaby(kid.id), await seedBaby(tutor.id)];
    const three = await seedDateWithEggs({ actor: kid, owner: tutor, own, visited: pet });
    const expected = three
      .map(({ id }) => id)
      .sort()
      .reverse();

    for (const scope of ['family', 'clan', 'family'] as const) {
      expect(await everyId(await phoneOf('kid'), scope)).toEqual(expected);
    }
  });

  it('R269: goes back 30 Clan days, in Madrid, for facts and for a sickness', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other } = world;
    const start = Date.UTC(2025, 11, 16, 23);
    const [first, before] = [
      await seedBaby(other.id, { ...EMPTY, wellbeing: 'sick' }),
      await seedBaby(other.id, { ...EMPTY, wellbeing: 'sick' }),
    ];
    const seed = { actor: kid, owner: other, pet: first };
    const last = await seedWallFact('interaction.help', { ...seed, at: start });
    await seedWallFact('interaction.help', { ...seed, at: start - 1 });
    const sick = await seedWallFact(SICK_TYPE, { owner: other, pet: first, at: start });
    await seedWallFact(SICK_TYPE, { owner: other, pet: before, at: start - 1 });

    for (const who of ['kid', 'other'] as const) {
      const ids = (await wallOf(await phoneOf(who), { scope: 'clan' })).entries;
      expect(idsOf(ids).sort()).toEqual([last.id, sick.id].sort());
      expect(ids.every(({ clanDay }) => clanDay === '2025-12-17')).toBe(true);
    }
    expect(await everyId(await phoneOf('kid'), 'family')).toEqual([last.id]);
    expect((await everyId(await phoneOf('other'), 'family')).sort()).toEqual(
      [last.id, sick.id].sort(),
    );
  });

  it('R269: bounds a sickness that nobody has saved too', async () => {
    const { world, phoneOf } = await setUp();
    const start = Date.UTC(2025, 11, 16, 23);
    const pet = await seedNeglectedPet(world.other.id, start);
    await seedNeglectedPet(world.other.id, start - 1);

    expect(await everyId(await phoneOf('kid'))).toEqual([sicknessId(pet, start)]);
  });

  it('R264: `today` is that of the Clan, and not that of UTC', async () => {
    const { clock, phoneOf } = await setUp();
    clock.advance(11.5 * 60 * MINUTE);

    const { serverNow, today } = await wallOf(await phoneOf('kid'), { scope: 'clan' });

    expect(new Date(serverNow).toISOString()).toBe('2026-01-15T23:30:00.000Z');
    expect(today).toBe('2026-01-16');
  });

  it('R269: has no `nextCursor` when only older ones are left', async () => {
    const { world, phoneOf } = await setUp();
    const { pet } = await helpsOf(world, WALL_PAGE);
    const at = TEST_NOW - 31 * DAY;
    await seedWallFact('interaction.help', { actor: world.kid, owner: world.other, pet, at });

    expect((await wallOf(await phoneOf('kid'), { scope: 'clan' })).nextCursor).toBeNull();
  });

  it('R271: a cursor is the place of any fact, or of a sickness that need not be', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, otherTutor } = world;
    const { seeded } = await helpsOf(world, 3);
    const middle = TEST_NOW - 1.5 * MINUTE;
    const pet = await seedBaby(otherTutor.id);
    const care = await seedWallFact('care.performed', { actor: otherTutor, pet, at: middle });
    const ofOthers = await seedWallFact('visit.made', {
      actor: other,
      owner: otherTutor,
      pet,
      at: middle,
    });
    const old = await seedWallFact('visit.made', {
      actor: kid,
      owner: other,
      pet,
      at: TEST_NOW - 60 * DAY,
    });
    const phone = await phoneOf('kid');
    const idsAfter = async (cursor: string) =>
      idsOf((await wallOf(phone, { scope: 'family', cursor })).entries);

    expect(await idsAfter(care.id)).toEqual([seeded[2]?.id]);
    expect(await idsAfter(ofOthers.id)).toEqual([seeded[2]?.id]);
    expect(await idsAfter(`${SICK_TYPE}:${AN_UNKNOWN_ID}:${middle}`)).toEqual([seeded[2]?.id]);
    expect(await idsAfter(old.id)).toEqual([]);
    expect(await idsAfter(`${SICK_TYPE}:${AN_UNKNOWN_ID}:0`)).toEqual([]);
    expect(await idsAfter(seeded[2]?.id as string)).toEqual([]);
  });

  it.each([
    'abc',
    AN_UNKNOWN_ID,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}:99999999999999999999`,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}:-1`,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}:1.5`,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}:`,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}`,
    `${SICK_TYPE}:${AN_UNKNOWN_ID}:1:2`,
    `${SICK_TYPE}:abc:1`,
    `carogotchi.became_sad:${AN_UNKNOWN_ID}:1`,
  ])('R271: refuses the cursor %s', async (cursor) => {
    const { phoneOf } = await setUp();
    const query = new URLSearchParams({ scope: 'clan', cursor });
    expect(await told(await (await phoneOf('kid')).get(`${WALL}?${query}`))).toEqual({
      status: 422,
      code: 'validation_failed',
      details: { fields: ['cursor'] },
    });
  });

  it('reads the instant in the id of a sickness', () => {
    expect(sickInstantOf(`${SICK_TYPE}:${AN_UNKNOWN_ID}:0`)).toBe(0);
    expect(sickInstantOf(`${SICK_TYPE}:${AN_UNKNOWN_ID}:${Number.MAX_SAFE_INTEGER}`)).toBe(
      Number.MAX_SAFE_INTEGER,
    );
    expect(sickInstantOf(`${SICK_TYPE}:${AN_UNKNOWN_ID}:9007199254740992`)).toBeNull();
    expect(sickInstantOf(`${SICK_TYPE}:${AN_UNKNOWN_ID}:1e3`)).toBeNull();
  });
});

describe('the segments', () => {
  it('R278, R279: «Familia» by the actor or the owner, once, and «Clan», all, equal', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, other, otherTutor } = world;
    const own = await seedBaby(kid.id);
    const sibling = await seedBaby(tutor.id);
    const theirs = await seedBaby(other.id);
    const sickAt = TEST_NOW - MINUTE;
    const ill = await seedNeglectedPet(other.id, sickAt);
    const helpsThem = await seedWallFact('interaction.help', {
      actor: kid,
      owner: other,
      pet: theirs,
    });
    const within = await seedWallFact('interaction.help', {
      actor: kid,
      owner: tutor,
      pet: sibling,
    });
    const [date, eggOfKid, eggOfOther] = await seedDateWithEggs({
      actor: kid,
      owner: other,
      own,
      visited: theirs,
    });
    const hatched = await seedWallFact('carogotchi.hatched', { actor: kid, pet: own });
    const among = await seedWallFact('visit.made', {
      actor: other,
      owner: otherTutor,
      pet: theirs,
    });
    const sick = sicknessId(ill, sickAt);
    const sorted = (...ids: string[]) => ids.sort();

    expect((await everyId(await phoneOf('kid'), 'family')).sort()).toEqual(
      sorted(helpsThem.id, within.id, date.id, eggOfKid.id, hatched.id),
    );
    expect((await everyId(await phoneOf('other'), 'family')).sort()).toEqual(
      sorted(helpsThem.id, date.id, eggOfOther.id, among.id, sick),
    );
    const everything = sorted(
      ...[helpsThem, within, date, eggOfKid, eggOfOther, hatched, among].map(({ id }) => id),
      sick,
    );
    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      const clan = (await everyPage(phone, 'clan')).flat();
      expect(idsOf(clan).sort()).toEqual(everything);
      const family = (await everyPage(phone, 'family')).flat();
      expect(clan.filter(({ id }) => idsOf(family).includes(id))).toStrictEqual(family);
    }
  });
});

describe('«ha enfermado»', () => {
  it('R272, R273: from the minute that it falls sick, the same once it is saved, until it heals', async () => {
    const { world, clock, phoneOf } = await setUp();
    const { other } = world;
    const pet = await seedBaby(other.id, { ...FULL, name: 'Brisa' });
    const sickAt = TEST_NOW + 3360 * MINUTE;
    const until = (minutes: number) => clock.advance(TEST_NOW + minutes * MINUTE - clock.now());
    const read = async () => (await wallOf(await phoneOf('kid'), { scope: 'clan' })).entries;

    until(3359);
    expect(await read()).toEqual([]);
    until(3360);
    const first = await read();
    expect(first).toStrictEqual([
      {
        id: sicknessId(pet, sickAt),
        type: SICK_TYPE,
        clanDay: '2026-01-17',
        actor: null,
        carogotchi: petOf(pet),
        other: null,
        owner: personOf(other),
        detail: {},
        visitable: true,
      },
    ]);
    until(4320);
    expect(await read()).toStrictEqual(first);

    await success(await takeCare(await phoneOf('other'), pet.id, 'feed'));
    expect((await facts()).map((fact) => (fact as { id?: unknown }).id)).toContain(first[0]?.id);
    const saved = await read();
    expect(saved.filter(({ type }) => type === SICK_TYPE)).toStrictEqual(first);

    await update('carogotchis', pet.id, {
      ...FULL,
      wellbeing: 'well',
      last_updated_at: clock.now(),
    });
    expect(await read()).toEqual([]);

    const again = clock.now() + 3360 * MINUTE;
    until(20_000);
    expect(idsOf(await read())).toEqual([sicknessId(pet, again)]);
    // Saved for the second time: the latest one, and not the first.
    await success(await takeCare(await phoneOf('other'), pet.id, 'feed'));
    expect(idsOf(await read())).toEqual([sicknessId(pet, again)]);
  });

  it('R274: goes with the help that heals it, which stays', async () => {
    const { world, clock, phoneOf } = await setUp();
    const pet = await seedNeglectedPet(world.other.id, TEST_NOW - MINUTE);
    const read = async () =>
      typesOf((await wallOf(await phoneOf('kid'), { scope: 'clan' })).entries);
    expect(await read()).toEqual([SICK_TYPE]);
    const helpers = ['kid', 'tutor', 'admin', 'otherTutor'] as const;
    let wellbeing = 'sick';
    for (const who of helpers) {
      for (const kind of ['feed', 'clean', 'cheer'] as const) {
        if (wellbeing !== 'sick') break;
        const { carogotchi } = await helped(await sendHelp(await phoneOf(who), pet.id, kind));
        wellbeing = carogotchi.wellbeing;
        clock.advance(MINUTE);
      }
    }

    expect(wellbeing).not.toBe('sick');
    const types = await read();
    expect(types.length).toBeGreaterThan(0);
    expect(new Set(types)).toEqual(new Set(['interaction.help']));
  });

  it('R275, R282: none for one without a stored change, nor of a Species nobody knows', async () => {
    const { world, phoneOf } = await setUp();
    const { other } = world;
    const ill = { ...EMPTY, wellbeing: 'sick' } as const;
    await seedBaby(other.id, ill);
    const unknown = await seedBaby(other.id, { ...ill, species_id: 'desconocida' });
    await seedWallFact(SICK_TYPE, { owner: other, pet: unknown });
    const visit = await seedWallFact('visit.made', {
      actor: world.kid,
      owner: other,
      pet: unknown,
    });

    const { entries } = await wallOf(await phoneOf('kid'), { scope: 'clan' });

    expect(idsOf(entries)).toEqual([visit.id]);
    expect(entries[0]).toMatchObject({
      carogotchi: { speciesId: 'desconocida' },
      visitable: false,
    });
  });

  it('R276: goes when its Carogotchi rests or its owner is retired, and their other entries stay', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, otherTutor } = world;
    const at = TEST_NOW - MINUTE;
    const ill = { ...EMPTY, wellbeing: 'sick' } as const;
    const rests = await seedAdult(other.id, ill);
    await seedBaby(other.id);
    const theirs = await seedBaby(otherTutor.id, ill);
    for (const [owner, pet] of [
      [other, rests],
      [otherTutor, theirs],
    ] as const) {
      await seedWallFact(SICK_TYPE, { owner, pet, at });
      await seedWallFact('visit.made', { actor: kid, owner, pet });
    }
    const read = async () => (await wallOf(await phoneOf('kid'), { scope: 'clan' })).entries;
    expect(typesOf(await read()).filter((type) => type === SICK_TYPE)).toHaveLength(2);

    await success(await sendToRest(await phoneOf('other'), rests.id));
    await retiredByAdmin(world, otherTutor.id);

    const left = await read();
    expect(typesOf(left)).toEqual(['visit.made', 'visit.made']);
    expect(left.map(({ visitable }) => visitable)).toEqual([false, false]);
    expect(left.map(({ carogotchi }) => carogotchi?.id).sort()).toEqual(
      [rests.id, theirs.id].sort(),
    );

    await success(await bringHome(await phoneOf('other'), rests.id));
    expect(idsOf(await read())).toContain(sicknessId(rests, at));
  });

  it('R277: takes its place before the cut, on whichever page', async () => {
    const { world, phoneOf } = await setUp();
    const { seeded } = await helpsOf(world, 45);
    const places = [TEST_NOW - 4.5 * MINUTE, TEST_NOW - 19 * MINUTE, TEST_NOW - 30.5 * MINUTE];
    const sick = [];
    for (const at of places) {
      sick.push({ id: sicknessId(await seedNeglectedPet(world.other.id, at), at), at });
    }
    const expected = [...seeded, ...sick].sort(newestFirst).map(({ id }) => id);

    for (const scope of ['clan', 'family'] as const) {
      const pages = await everyPage(await phoneOf('other'), scope);
      expect(pages.map((page) => page.length)).toEqual([20, 20, 8]);
      expect(idsOf(pages.flat())).toEqual(expected);
    }
  });
});

describe('names and visits', () => {
  it('R280, R283: are those of now, also of who is retired and of one that rests', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, retired } = world;
    const pet = await seedBaby(other.id, { name: 'Brisa' });
    const egg = await seedReadyEgg(other.id);
    const gone = await seedAdult(retired.id, { name: 'Lejos' });
    await seedWallFact('interaction.help', { actor: retired, owner: other, pet });
    await seedWallFact('visit.made', { actor: kid, owner: other, pet: egg });
    await seedWallFact('visit.made', { actor: kid, owner: retired, pet: gone });
    const read = async () => {
      const { entries } = await wallOf(await phoneOf('kid'), { scope: 'clan' });
      return (id: string) => entries.find(({ carogotchi }) => carogotchi?.id === id);
    };
    const old = await read();
    expect(old(egg.id)?.carogotchi).toStrictEqual({ ...petOf(egg), name: null });
    expect(old(gone.id)).toMatchObject({ owner: personOf(retired), carogotchi: petOf(gone) });
    expect(old(pet.id)?.actor).toStrictEqual(personOf(retired));

    await success(await renamePet(await phoneOf('other'), pet.id, 'Ola'));
    await success(await hatch(await phoneOf('other'), egg.id, 'Nube'));
    await update('members', other.id, { display_name: 'Iris', avatar_id: 'avatar-5' });

    const now = await read();
    expect(now(pet.id)?.carogotchi?.name).toBe('Ola');
    expect(now(egg.id)?.carogotchi).toMatchObject({ name: 'Nube', stage: 'baby' });
    expect(now(pet.id)?.owner).toStrictEqual({
      id: other.id,
      displayName: 'Iris',
      avatarId: 'avatar-5',
    });
  });

  it('R281: `visitable` says what the visit would, but for one`s own', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, tutor, retired } = world;
    const pets = [
      [other, await seedBaby(other.id), true],
      [tutor, await seedCarogotchi(tutor.id), true],
      [kid, await seedBaby(kid.id), false],
      [other, await seedResting(other.id), false],
      [retired, await seedBaby(retired.id), false],
      [other, await seedBaby(other.id, { species_id: 'desconocida' }), false],
    ] as const;
    // By somebody else: that of who reads is about the owner and not about the actor.
    for (const [owner, pet] of pets) await seedWallFact('visit.made', { actor: tutor, owner, pet });
    const phone = await phoneOf('kid');

    const { entries } = await wallOf(phone, { scope: 'clan' });

    for (const [owner, pet, visitable] of pets) {
      const entry = entries.find(({ carogotchi }) => carogotchi?.id === pet.id);
      expect(entry?.visitable).toBe(visitable);
      const { status } = await phone.get(pagePath(pet.id));
      expect(status === 200 && owner.id !== kid.id).toBe(visitable);
    }
    const ofOwner = (await wallOf(await phoneOf('other'), { scope: 'clan' })).entries;
    expect(
      ofOwner
        .filter(({ visitable }) => visitable)
        .map(({ carogotchi }) => carogotchi?.id)
        .sort(),
    ).toEqual([pets[1][1].id, pets[2][1].id].sort());
  });
});

describe('at the same time as something else', () => {
  it('R284: a sickness saved between the Carogotchis and the facts is there once', async () => {
    const { world, phoneOf } = await setUp();
    const at = TEST_NOW - MINUTE;
    const pet = await seedNeglectedPet(world.other.id, at);
    const owner = await phoneOf('other');
    for (const scope of ['clan', 'family'] as const) {
      const { store } = hookedStore({
        read: async () => success(await takeCare(owner, pet.id, 'feed')),
      });
      const { entries } = await wallOf(sameBrowser(owner, { store }), { scope });
      expect(idsOf(entries)).toEqual([sicknessId(pet, at)]);
    }
  });

  it('R284: whichever is read first, a sickness that is saved right after is not lost', async () => {
    const { world, phoneOf } = await setUp();
    const at = TEST_NOW - MINUTE;
    const pet = await seedNeglectedPet(world.other.id, at);
    const owner = await phoneOf('other');
    const real = createD1Store(testEnv.DB);
    let saved = false;
    const store: Store = {
      ...real,
      query: async <Row>(sql: string, params?: readonly SqlValue[]) => {
        const found = await real.query<Row>(sql, params);
        if (!saved && /\b(FROM activity|JOIN carogotchis)\b/.test(sql)) {
          saved = true;
          await success(await takeCare(owner, pet.id, 'feed'));
        }
        return found;
      },
    };

    const { entries } = await wallOf(sameBrowser(owner, { store }), { scope: 'clan' });

    expect(saved).toBe(true);
    expect(idsOf(entries)).toEqual([sicknessId(pet, at)]);
  });

  it('R285, R286: saved or healed between two pages, nothing is repeated nor lost', async () => {
    const { world, clock, phoneOf } = await setUp();
    const { seeded } = await helpsOf(world, 30);
    const [cursorAt, laterAt] = [TEST_NOW - 18.5 * MINUTE, TEST_NOW - 25.5 * MINUTE];
    // The first one is the last of the first page, and so the cursor.
    const [atCut, later] = [
      await seedNeglectedPet(world.other.id, cursorAt),
      await seedNeglectedPet(world.other.id, laterAt),
    ];
    const phone = await phoneOf('kid');
    const first = await wallOf(phone, { scope: 'clan' });
    expect(first.nextCursor).toBe(sicknessId(atCut, cursorAt));
    const cursor = first.nextCursor as string;
    const facts = seeded.slice(19).map(({ id }) => id);
    const withLater = [...facts];
    withLater.splice(7, 0, sicknessId(later, laterAt));
    const second = async () => idsOf((await wallOf(phone, { scope: 'clan', cursor })).entries);
    expect(await second()).toEqual(withLater);

    clock.advance(1);
    const owner = await phoneOf('other');
    for (const pet of [atCut, later]) await success(await takeCare(owner, pet.id, 'feed'));
    expect(await second()).toEqual(withLater);

    const well = { ...FULL, wellbeing: 'well', last_updated_at: clock.now() };
    for (const pet of [atCut, later]) await update('carogotchis', pet.id, well);
    expect(await second()).toEqual(facts);
  });

  it('R271: a fact that is stored later is after the cursor or before it, by its instant', async () => {
    const { world, phoneOf } = await setUp();
    const { pet, seeded } = await helpsOf(world, 25);
    const phone = await phoneOf('kid');
    const seed = { actor: world.kid, owner: world.other, pet };
    for (const scope of ['clan', 'family'] as const) {
      const { nextCursor } = await wallOf(phone, { scope });
      const cursor = nextCursor as string;
      const before = idsOf((await wallOf(phone, { scope, cursor })).entries);
      const late = await seedWallFact('visit.made', { ...seed, at: TEST_NOW - 21.5 * MINUTE });
      const early = await seedWallFact('visit.made', { ...seed, at: TEST_NOW - 0.5 * MINUTE });
      const now = idsOf((await wallOf(phone, { scope, cursor })).entries);
      expect(now).toContain(late.id);
      expect(now).not.toContain(early.id);
      expect(now.filter((id) => id !== late.id)).toEqual(before);
      expect(idsOf((await wallOf(phone, { scope })).entries)).toContain(early.id);
    }
    expect(seeded).toHaveLength(25);
  });

  it('while facts are being written, no page repeats one nor loses one that was there', async () => {
    const { world, phoneOf } = await setUp();
    const { pet, seeded } = await helpsOf(world, 65);
    const phone = await phoneOf('kid');
    const seed = { actor: world.kid, owner: world.other, pet };
    for (const scope of ['clan', 'family'] as const) {
      const seen: string[] = [];
      let cursor: string | null = null;
      let ago = 0;
      do {
        const [read]: [WallResponse, ...unknown[]] = await Promise.all([
          wallOf(phone, { scope, ...(cursor !== null && { cursor }) }),
          ...[0.1, 0.3, 0.6].map((part) => {
            ago += 7;
            return seedWallFact('visit.made', { ...seed, at: TEST_NOW - (ago + part) * MINUTE });
          }),
        ]);
        seen.push(...idsOf(read.entries));
        cursor = read.nextCursor;
      } while (cursor !== null);
      expect(new Set(seen).size).toBe(seen.length);
      const old = seeded.map(({ id }) => id);
      expect(seen.filter((id) => old.includes(id))).toEqual(old);
    }
  });

  it('R287: an owner who is retired meanwhile gives the answer before or the one after', async () => {
    const { world, phoneOf } = await setUp();
    const { pet } = await helpsOf(world, 1);
    const phone = await phoneOf('kid');
    const { store } = hookedStore({ read: () => retiredByAdmin(world, world.other.id) });

    const during = await wallOf(sameBrowser(phone, { store }), { scope: 'clan' });
    const next = await wallOf(phone, { scope: 'clan' });

    expect(during.entries.map(({ visitable }) => visitable)).toEqual([true]);
    expect(next.entries).toStrictEqual([{ ...during.entries[0], visitable: false }]);
    expect(next.entries[0]?.carogotchi?.id).toBe(pet.id);
  });
});

describe('what it costs and what it leaves', () => {
  it('R289, R290: as many queries for any Clan, each by its index and none that sorts', async () => {
    const { world, phoneOf } = await setUp();
    const { seeded } = await helpsOf(world, 25);
    const fact = seeded[19]?.id as string;
    const ofSickness = `${SICK_TYPE}:${AN_UNKNOWN_ID}:${TEST_NOW - 5 * MINUTE}`;
    const asks = [
      ['clan', undefined, 5],
      ['clan', ofSickness, 5],
      ['clan', fact, 6],
      ['family', undefined, 7],
      ['family', ofSickness, 7],
      ['family', fact, 8],
    ] as const;
    const { phone, asked } = watched(await phoneOf('kid'));
    const cost = async () => {
      const counts = [];
      for (const [scope, cursor] of asks) {
        asked.length = 0;
        await wallOf(phone, { scope, ...(cursor && { cursor }) }, AUTO);
        const game = asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/.test(sql));
        for (const { sql, values } of game) {
          expect(values.length).toBeLessThanOrEqual(100);
          if (!/\bFROM activity\b/.test(sql)) continue;
          const { results } = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
            .bind(...values)
            .all<{ detail: string }>();
          expect(results.map(({ detail }) => detail)).toEqual([planOf(sql, cursor)]);
        }
        counts.push(game.length);
      }
      return counts;
    };
    const planOf = (sql: string, cursor?: string) => {
      const range = cursor ? 'occurred_at>? AND occurred_at<?' : 'occurred_at>?';
      if (/WHERE id = \?/.test(sql)) {
        return 'SEARCH activity USING INDEX sqlite_autoindex_activity_2 (id=?)';
      }
      if (/clan_day IN/.test(sql)) {
        return 'SEARCH a USING INDEX activity_day_type (clan_day=? AND type=?)';
      }
      if (/owner_family_id = \?/.test(sql)) {
        return `SEARCH a USING INDEX activity_owner_family (owner_family_id=? AND ${range})`;
      }
      if (/actor_family_id = \?/.test(sql)) {
        return `SEARCH a USING INDEX activity_actor_family (actor_family_id=? AND ${range})`;
      }
      return `SEARCH a USING INDEX activity_occurred (${range})`;
    };
    const expected = asks.map(([, , count]) => count);

    expect(await cost()).toEqual(expected);
    await seedMany(world.other.id, 120, TEST_NOW, { stage: 'baby', ...EMPTY });
    await helpsOf(world, 200);
    for (let ago = 0; ago < 40; ago += 1) {
      await seedNeglectedPet(world.other.id, TEST_NOW - ago * MINUTE);
    }
    expect(await cost()).toEqual(expected);
  });

  it('R263, R294: writes nothing and logs neither the query nor a name', async () => {
    const { world, phoneOf } = await setUp();
    await seedNeglectedPet(world.other.id, TEST_NOW - MINUTE);
    const { seeded } = await helpsOf(world, 1);
    const cursor = seeded[0]?.id as string;
    const phone = await phoneOf('kid');
    const before = await snapshot();
    const logged = captureConsole();

    await wallOf(phone, { scope: 'family' }, AUTO);
    await wallOf(phone, { scope: 'clan', cursor }, AUTO);
    await phone.get(`${WALL}?scope=clan&cursor=abc`, AUTO);

    expect(await snapshot()).toEqual(before);
    expect(logged.lines).toHaveLength(3);
    expect(logged.text()).toContain('"route":"/api/wall"');
    expect(logged.text()).not.toMatch(/scope|cursor|clan\b|abc|Brote/);
    expect(logged.text()).not.toContain(cursor);
    expect(logged.text()).not.toContain(world.kid.display_name);
  });

  it('R260 to R262: refuses the query first, and then whoever has no session', async () => {
    const { phoneOf } = await setUp();
    const phone = await phoneOf('kid');
    const refusal = async (query: string, from = phone) => told(await from.get(`${WALL}${query}`));
    const invalid = (field: string) => ({
      status: 422,
      code: 'validation_failed',
      details: { fields: [field] },
    });

    for (const from of [phone, newBrowser()]) {
      expect(await refusal('', from)).toEqual(invalid('scope'));
      expect(await refusal('?scope=family&familyId=x', from)).toEqual(invalid('familyId'));
      expect(await refusal('?scope=clan&cursor=', from)).toEqual(invalid('cursor'));
    }
    expect(await refusal('?scope=clan&cursor=abc', newBrowser())).toMatchObject({
      status: 401,
      code: 'unauthenticated',
    });
  });
});
