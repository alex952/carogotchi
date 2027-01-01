/** «What an entry is» of CONTRACTS-8.1.md (R264 to R268, R282, R283). */
import type { ActivityType } from '@caromagotchi/contracts/activity';
import { WALL_FACT_TYPES } from '@caromagotchi/contracts/wall';
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp } from '../collection/setup';
import { success } from '../support/adoption';
import {
  adopt,
  evolve,
  forgetEvolveEgg,
  hatch,
  SPECIES,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import {
  dated,
  FRIENDSHIP_SPECIES,
  friendshipSpecies,
  ROOMY,
  seedFriendship,
  sendDate,
} from '../support/friendship';
import { rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { MINUTE, phoneAt, seedFact, seedNeglectedPet } from '../support/metrics';
import { clanDay } from '../support/seams';
import {
  emoted,
  gifted,
  helped,
  personOf,
  seedNeedy,
  sendEmote,
  sendGift,
  sendHelp,
  visited,
} from '../support/social';
import { seedDateWithEggs, seedWallFact, WALL, wallOf } from '../support/wall';
import {
  entryOf,
  entryWith,
  firstIds,
  NOW,
  neighbours,
  SCOPES,
  SICK,
  sickEntry,
  sickIdOf,
  wallPet,
} from './setup';

beforeEach(resetDatabase);

const LOST = 'no-such-species';

describe('the answer (R264)', () => {
  it('E08-REQ-01: is whole, compared as it was sent', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const fact = await seedWallFact('visit.made', { actor: kid, owner: other, pet });

    const { body } = await success(await phone.get(`${WALL}?scope=clan`));

    expect(body).toStrictEqual({
      serverNow: NOW,
      memberId: kid.id,
      today: '2026-01-15',
      entries: [
        {
          id: fact.id,
          type: 'visit.made',
          clanDay: '2026-01-15',
          actor: personOf(kid),
          carogotchi: { id: pet.id, name: 'Brisa', speciesId: pet.species_id, stage: 'baby' },
          other: null,
          owner: personOf(other),
          detail: {},
          visitable: true,
        },
      ],
      nextCursor: null,
    });
  });

  it('E08-REQ-01: `today` is that of the Clan, and each entry has the day of its instant', async () => {
    const { world, kid, other, pet } = await neighbours();
    // Half past midnight in Madrid, and still the 15th in UTC.
    const instant = Date.UTC(2026, 0, 15, 23, 30);
    const facts = [
      await seedWallFact('visit.made', { actor: kid, owner: other, pet, at: instant }),
      await seedWallFact('visit.made', {
        actor: kid,
        owner: other,
        pet,
        at: instant - 30 * MINUTE,
      }),
      await seedWallFact('visit.made', {
        actor: kid,
        owner: other,
        pet,
        at: instant - 30 * MINUTE - 1,
      }),
    ];

    const read = await wallOf(await phoneAt(instant, kid, world.codeA.id), { scope: 'clan' });

    expect(read).toMatchObject({ serverNow: instant, today: '2026-01-16' });
    expect(read.entries.map(({ id, clanDay: day }) => [id, day])).toEqual([
      [facts[0]?.id, '2026-01-16'],
      [facts[1]?.id, '2026-01-16'],
      [facts[2]?.id, '2026-01-15'],
    ]);
  });
});

describe('each type (R265 to R267)', () => {
  it.each<[ActivityType, object]>([
    ['visit.made', {}],
    ['interaction.help', { kind: 'feed' }],
    // Ruled after the contract: nothing says which item it was.
    ['interaction.gift', {}],
    ['interaction.emote', { emoteId: 'hola' }],
  ])(
    'E08-REQ-05, E08-REQ-06: `%s`, of whoever makes it to that of another',
    async (type, detail) => {
      const { phone, kid, other, pet } = await neighbours();
      const fact = await seedWallFact(type, { actor: kid, owner: other, pet });

      for (const scope of SCOPES) {
        expect((await wallOf(phone, { scope })).entries).toStrictEqual([
          entryOf(fact, { actor: kid, owner: other, pet, detail, visitable: true }),
        ]);
      }
    },
  );

  it('D-E08-18, ruling of the orchestrator: a gift says neither its item nor whether it did anything', async () => {
    const { phone, kid, other, pet } = await neighbours();
    await seedWallFact('interaction.gift', { actor: kid, owner: other, pet });

    for (const scope of SCOPES) {
      const text = await (await phone.get(`${WALL}?scope=${scope}`)).text();
      expect(text, 'control').toContain('interaction.gift');
      for (const secret of ['itemId', 'tirita', 'applied']) expect(text).not.toContain(secret);
    }
  });

  it('E08-REQ-06: `interaction.date`: the visited one, and that of whoever had it apart', async () => {
    const { phone, phoneOf, kid, other, mine, pet } = await neighbours();
    const fact = await seedWallFact('interaction.date', {
      actor: kid,
      owner: other,
      pet,
      other: mine,
      payload: { points: 19, level: 4 },
    });
    const whole = { actor: kid, owner: other, pet, other: mine, detail: { level: 4 } };

    expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
      entryOf(fact, { ...whole, visitable: true }),
    ]);
    // `carogotchi` is of its owner, also when they are the one who reads.
    expect((await wallOf(await phoneOf('other'), { scope: 'clan' })).entries).toStrictEqual([
      entryOf(fact, { ...whole, visitable: false }),
    ]);
    expect(await (await phone.get(`${WALL}?scope=clan`)).text()).not.toContain('points');
  });

  it.each(['normal', 'friendship'] as const)(
    'E08-REQ-06: `carogotchi.hatched` with the origin `%s`, and `carogotchi.evolved`',
    async (origin) => {
      const { phone, other, pet } = await neighbours();
      const born = await seedWallFact('carogotchi.hatched', {
        actor: other,
        pet,
        origin,
        at: NOW - 1,
      });
      const grown = await seedWallFact('carogotchi.evolved', { actor: other, pet });
      const whole = { actor: other, owner: other, pet, visitable: true };

      expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
        entryOf(grown, whole),
        entryOf(born, { ...whole, detail: { origin } }),
      ]);
    },
  );

  it('E08-REQ-06: `egg.granted` by playing has whoever got it, and no Carogotchi', async () => {
    const { phone, other } = await neighbours();
    const fact = await seedWallFact('egg.granted', { actor: other });

    expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
      entryOf(fact, {
        actor: other,
        owner: other,
        detail: { origin: 'normal', speciesId: SPECIES.id },
      }),
    ]);
  });

  it('E08-REQ-06: that of an adoption has its Carogotchi, which is the egg', async () => {
    const { phone, other } = await neighbours();
    const egg = await seedCarogotchi(other.id);
    const fact = await seedWallFact('egg.granted', {
      actor: other,
      pet: egg,
      payload: { speciesId: SPECIES.id, reason: 'adoption' },
    });

    expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
      entryOf(fact, {
        actor: other,
        owner: other,
        pet: egg,
        detail: { origin: 'normal', speciesId: SPECIES.id },
        visitable: true,
      }),
    ]);
  });

  it('E08-REQ-06 (D-E08-13): an egg of friendship has no author, and nothing says of whose friend it is', async () => {
    const { phone, phoneOf, kid, other, mine, pet } = await neighbours();
    const payload = {
      speciesId: FRIENDSHIP_SPECIES[0],
      reason: 'friendship',
      friendshipId: crypto.randomUUID(),
      milestone: 7,
      ownCarogotchiId: pet.id,
      otherCarogotchiId: mine.id,
    };
    const fact = await seedWallFact('egg.granted', {
      actor: kid,
      owner: other,
      origin: 'friendship',
      payload,
    });
    const whole = entryOf(fact, {
      owner: other,
      detail: { origin: 'friendship', speciesId: payload.speciesId },
    });

    for (const [reader, scope] of [
      [phone, 'clan'],
      [await phoneOf('other'), 'family'],
      [await phoneOf('other'), 'clan'],
    ] as const) {
      expect((await wallOf(reader, { scope })).entries).toStrictEqual([whole]);
    }
    const { entries } = await wallOf(phone, { scope: 'clan' });
    const text = JSON.stringify(entries);
    const secrets = [kid.id, kid.display_name, mine.id, pet.id, payload.friendshipId];
    for (const secret of [...secrets, 'milestone', 'reason', 'friendshipId']) {
      expect(text, String(secret)).not.toContain(secret);
    }
  });

  it('E08-REQ-06: one of friendship whose row does have Carogotchis gives them neither', async () => {
    const { phone, kid, other, mine, pet } = await neighbours();
    const origin = 'friendship';
    await seedWallFact('egg.granted', { actor: kid, owner: other, pet, other: mine, origin });

    expect((await wallOf(phone, { scope: 'clan' })).entries).toMatchObject([
      { actor: null, carogotchi: null, other: null, visitable: false },
    ]);
  });

  it('E08-REQ-06, E08-REQ-10: `carogotchi.became_sick` is of nobody', async () => {
    const { phone, phoneOf, other, world } = await neighbours();
    const sick = await seedNeglectedPet(other.id, NOW - 1);

    expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
      sickEntry(sick, world.other, NOW - 1),
    ]);
    expect((await wallOf(await phoneOf('other'), { scope: 'family' })).entries).toStrictEqual([
      sickEntry(sick, world.other, NOW - 1, { visitable: false }),
    ]);
  });
});

describe('what the game leaves (R267)', () => {
  it('E08-REQ-05, E08-REQ-06: one of each type, saved by its command', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, other } = world;
    const mine = await seedBaby(kid.id, { ...ROOMY, name: 'Musgo' });
    const pet = await seedNeedy(other.id, { name: 'Brisa' });
    const grown = await seedGrownBaby(other.id, { name: 'Junco' });
    const egg = await seedReadyEgg(other.id);
    await forgetEvolveEgg(grown.id);
    // Two dates more and there is an egg for each.
    await seedFriendship(mine, pet, 19);
    await seedStack(kid.id, 'baya', 1);
    const [phone, theirs] = [await phoneOf('kid'), await phoneOf('other')];

    await visited(phone, pet.id);
    await helped(await sendHelp(phone, pet.id, 'clean'));
    await gifted(await sendGift(phone, pet.id, 'baya'));
    await emoted(await sendEmote(phone, pet.id, 'risa'));
    await dated(await sendDate(phone, pet.id, mine.id));
    await success(await hatch(theirs, egg.id, 'Nube'));
    await success(await evolve(theirs, grown.id));
    await success(await adopt(await phoneOf('tutor')), 201);

    const { entries } = await wallOf(phone, { scope: 'clan' });

    const found = (type: string) =>
      entries
        .filter((entry) => entry.type === type)
        .map(({ id: _, clanDay: day, ...rest }) => {
          expect(day).toBe('2026-01-15');
          return rest;
        });
    const whole = (type: string, who: Parameters<typeof entryOf>[1]) => {
      const { id: _, clanDay: _day, ...rest } = entryOf({ id: '', type, clanDay: '' }, who);
      return rest;
    };
    const toBrisa = { actor: kid, owner: other, pet, visitable: true };
    expect(found('visit.made')).toStrictEqual([whole('visit.made', toBrisa)]);
    expect(found('interaction.help')).toStrictEqual([
      whole('interaction.help', { ...toBrisa, detail: { kind: 'clean' } }),
    ]);
    expect(found('interaction.gift')).toStrictEqual([whole('interaction.gift', toBrisa)]);
    expect(found('interaction.emote')).toStrictEqual([
      whole('interaction.emote', { ...toBrisa, detail: { emoteId: 'risa' } }),
    ]);
    const [date] = found('interaction.date');
    expect(date).toStrictEqual(
      whole('interaction.date', {
        ...toBrisa,
        other: mine,
        detail: { level: expect.any(Number) },
      }),
    );
    const ofOther = { actor: other, owner: other, visitable: true };
    expect(found('carogotchi.hatched')).toStrictEqual([
      whole('carogotchi.hatched', {
        ...ofOther,
        pet: { ...egg, name: 'Nube', stage: 'baby' },
        detail: { origin: 'normal' },
      }),
    ]);
    expect(found('carogotchi.evolved')).toStrictEqual([
      whole('carogotchi.evolved', { ...ofOther, pet: { ...grown, stage: 'adult' } }),
    ]);
    // Of the adoption, of the one that grew and of the date, which gives one to each.
    const eggs = found('egg.granted');
    const [adopted] = (await rows('carogotchis')).filter((row) => row.member_id === tutor.id);
    expect(eggs).toHaveLength(4);
    expect(eggs).toContainEqual(
      whole('egg.granted', {
        actor: tutor,
        owner: tutor,
        pet: adopted as unknown as typeof egg,
        detail: { origin: 'normal', speciesId: adopted?.species_id },
        visitable: true,
      }),
    );
    expect(eggs).toContainEqual(
      whole('egg.granted', {
        actor: other,
        owner: other,
        detail: { origin: 'normal', speciesId: expect.any(String) },
      }),
    );
    for (const owner of [kid, other]) {
      expect(eggs).toContainEqual(
        whole('egg.granted', {
          owner,
          detail: { origin: 'friendship', speciesId: expect.any(String) },
        }),
      );
    }
    expect(friendshipSpecies(0), 'control').toBeTruthy();
    const types = new Set(entries.map(({ type }) => type));
    expect([...types].sort()).toEqual([...WALL_FACT_TYPES].sort());
  });

  it('E08-REQ-11: and the ninth, which the care of its owner saves', async () => {
    const { phone, phoneOf, other, world } = await neighbours();
    const sick = await seedNeglectedPet(other.id, NOW - 7);
    await success(await takeCare(await phoneOf('other'), sick.id, 'clean'));
    expect((await rows('activity')).map(({ id }) => id)).toContain(sickIdOf(sick, NOW - 7));

    expect((await wallOf(phone, { scope: 'clan' })).entries).toStrictEqual([
      sickEntry(sick, world.other, NOW - 7),
    ]);
  });
});

describe('what is never there (R268)', () => {
  it.each<ActivityType>([
    'care.performed',
    'carogotchi.adopted',
    'carogotchi.became_sad',
    'carogotchi.recovered',
    'friendship.level_up',
    'item.granted',
    'item.used',
  ])('E08-REQ-05: `%s`', async (type) => {
    const { phone, kid, other, pet } = await neighbours();
    await seedWallFact(type, { actor: kid, owner: other, pet });
    await seedWallFact(type, { actor: other, pet });
    const control = await seedWallFact('visit.made', { actor: kid, owner: other, pet });

    for (const scope of SCOPES) expect(await firstIds(phone, scope)).toEqual([control.id]);
  });

  it('E08-REQ-05: nor a type that a later story adds', async () => {
    const { phone, kid, other, pet } = await neighbours();
    for (const type of ['interaction.live_date', 'visit.made.again', 'carogotchi.flew']) {
      await seedFact({ type, at: NOW, actor: kid, owner: other, carogotchiId: pet.id });
    }

    for (const scope of SCOPES) {
      expect(await wallOf(phone, { scope })).toMatchObject({ entries: [], nextCursor: null });
    }
  });

  it('E08-REQ-08: they take no place in a page', async () => {
    const { phone, kid, other, pet, seedVisits } = await neighbours();
    const seeded = await seedVisits(20, NOW - 1000);
    for (let index = 0; index < 30; index += 1) {
      await seedWallFact('care.performed', { actor: other, pet, at: NOW - index * 900 });
      await seedWallFact('item.granted', { actor: kid, at: NOW - index * 900 });
    }

    for (const scope of SCOPES) {
      const read = await wallOf(phone, { scope });
      expect(read.entries.map(({ id }) => id)).toEqual(seeded.map(({ id }) => id));
      expect(read.nextCursor).toBeNull();
    }
  });
});

describe('a fact that cannot be read, or that says more (R268)', () => {
  const WRONG: readonly unknown[] = [null, 'feed', 7, [], [{ kind: 'feed' }]];
  const BY_TYPE = {
    'visit.made': [],
    'interaction.help': [{}, { kind: 3 }, { kind: null }],
    'interaction.gift': [{}, { itemId: 3 }],
    'interaction.emote': [{}, { emoteId: ['hola'] }],
    'interaction.date': [{}, { level: 'four' }, { level: -1 }, { level: 1.5 }, { points: 3 }],
    'carogotchi.hatched': [],
    'carogotchi.evolved': [],
    'egg.granted': [{}, { speciesId: 4 }, { speciesId: '' }],
  } as const;

  it.each(WALL_FACT_TYPES)('E08-REQ-06: `%s` is an entry all the same', async (type) => {
    const { phone, kid, other, mine, pet } = await neighbours();
    const isOfOwner = ['carogotchi.hatched', 'carogotchi.evolved', 'egg.granted'].includes(type);
    const actor = isOfOwner ? other : kid;
    const isDate = type === 'interaction.date';
    const hasOrigin = ['carogotchi.hatched', 'egg.granted'].includes(type);
    for (const payload of [...WRONG, ...BY_TYPE[type]]) {
      const fact = await seedWallFact(type, {
        actor,
        owner: other,
        pet,
        ...(isDate && { other: mine }),
        payload,
      });
      expect(await entryWith(phone, fact.id), JSON.stringify(payload)).toStrictEqual(
        entryOf(fact, {
          actor,
          owner: other,
          pet,
          ...(isDate && { other: mine }),
          detail: hasOrigin ? { origin: 'normal' } : {},
          visitable: true,
        }),
      );
    }
  });

  it('E08-REQ-06: nor does a text that is no JSON close the Muro', async () => {
    const { phone, kid, other, pet, seedVisits } = await neighbours();
    await seedVisits(1, NOW - 1000);
    const id = crypto.randomUUID();
    await testEnv.DB.prepare(
      `INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id,
         owner_member_id, owner_family_id, clan_day, occurred_at, recorded_at, payload)
       VALUES (1000, ?, 'interaction.help', ?, ?, ?, ?, ?, '2026-01-15', ?, ?, '{nope')`,
    )
      .bind(id, kid.id, kid.family_id, pet.id, other.id, other.family_id, NOW, NOW)
      .run();

    const { entries } = await wallOf(phone, { scope: 'clan' });

    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ id, detail: {} });
  });

  it.each([
    ['interaction.help', { kind: 'sing', at: 1 }, { kind: 'sing' }],
    ['interaction.emote', { emoteId: 'later', message: 'x' }, { emoteId: 'later' }],
    ['interaction.gift', { itemId: 'later', applied: true, quantity: 2 }, {}],
    ['visit.made', { minutes: 3 }, {}],
    ['carogotchi.evolved', { minutes: 3 }, {}],
    [
      'carogotchi.hatched',
      { speciesId: SPECIES.id, luck: 1, origin: 'moon' },
      { origin: 'normal' },
    ],
    [
      'egg.granted',
      { speciesId: SPECIES.id, reason: 'later', origin: 'moon' },
      { origin: 'normal', speciesId: SPECIES.id },
    ],
  ] as const)(
    'E08-REQ-06 (AD-44): of a `%s` with %j only what is known goes out',
    async (type, payload, detail) => {
      const { phone, kid, other, pet } = await neighbours();
      const fact = await seedWallFact(type, { actor: kid, owner: other, pet, payload });

      expect((await entryWith(phone, fact.id))?.detail).toStrictEqual(detail);
    },
  );
});

describe('no time goes out (R266)', () => {
  it('E08-REQ-06 (D-E08-03): neither with a name nor as a figure, at any depth', async () => {
    const { phone, kid, other, mine, pet } = await neighbours();
    const at = NOW - 12_345;
    for (const type of WALL_FACT_TYPES)
      await seedWallFact(type, { actor: kid, owner: other, pet, at });
    await seedDateWithEggs({ actor: kid, owner: other, own: mine, visited: pet, at });
    const sick = await seedNeglectedPet(other.id, at);

    for (const scope of SCOPES) {
      const response = await phone.get(`${WALL}?scope=${scope}`);
      const text = await response.text();
      expect(response.status, text).toBe(200);
      const { entries } = JSON.parse(text) as { entries: unknown[] };
      expect(entries.length).toBeGreaterThan(WALL_FACT_TYPES.length);
      const keys = new Set<string>();
      const numbers: number[] = [];
      JSON.stringify(entries, (key, value: unknown) => {
        if (key && Number.isNaN(Number(key))) keys.add(key);
        if (typeof value === 'number') numbers.push(value);
        return value;
      });
      const known = 'id type clanDay actor carogotchi other owner detail visitable'.split(' ');
      const parts = 'displayName avatarId name speciesId stage kind emoteId level origin'.split(
        ' ',
      );
      expect([...keys].filter((key) => ![...known, ...parts].includes(key))).toEqual([]);
      expect(Math.max(...numbers), 'only the level of a date').toBeLessThanOrEqual(5);
      // It is left in the id of a sickness, which is accepted.
      const rest = text.replaceAll(sickIdOf(sick, at), '');
      for (const instant of [at, Math.floor(at / 1000), new Date(at).toISOString().slice(11, 16)]) {
        expect(rest).not.toContain(String(instant));
      }
    }
  });
});

describe('a Species that the content does not know (R282)', () => {
  it('E08-REQ-14: keeps its entries as they are, and is not visitable', async () => {
    const { phone, kid, other, mine } = await neighbours();
    const lost = await seedBaby(other.id, { name: 'Raro', species_id: LOST });
    const visit = await seedWallFact('visit.made', { actor: kid, owner: other, pet: lost });
    const date = await seedWallFact('interaction.date', {
      actor: kid,
      owner: other,
      pet: lost,
      other: mine,
      at: NOW - 1,
    });

    const { entries } = await wallOf(phone, { scope: 'clan' });

    expect(entries).toStrictEqual([
      entryOf(visit, { actor: kid, owner: other, pet: lost }),
      entryOf(date, { actor: kid, owner: other, pet: lost, other: mine, detail: { level: 0 } }),
    ]);
    expect(entries[0]?.carogotchi?.speciesId).toBe(LOST);
  });

  it('E08-REQ-10: has no sickness, saved or not', async () => {
    const { phone, other } = await neighbours();
    const seed = { wellbeing: 'sick', species_id: LOST } as const;
    const saved = await seedBaby(other.id, seed);
    await seedWallFact(SICK, { owner: other, pet: saved, at: NOW - 5 });
    const pending = await seedNeglectedPet(other.id, NOW - 9);
    await update('carogotchis', pending.id, { species_id: LOST });

    for (const scope of SCOPES) expect(await firstIds(phone, scope)).toEqual([]);
  });

  it('E08-REQ-06: an egg granted of it says it too', async () => {
    const { phone, other } = await neighbours();
    const payload = { speciesId: LOST, reason: 'streak' };
    const fact = await seedWallFact('egg.granted', { actor: other, payload });

    expect((await entryWith(phone, fact.id))?.detail).toStrictEqual({
      origin: 'normal',
      speciesId: LOST,
    });
  });
});

describe('an egg that is the Carogotchi of an entry (R283)', () => {
  it('E08-REQ-06, E08-REQ-12: has no name until it hatches, and then it has in all of them', async () => {
    const { phone, phoneOf, kid, other } = await neighbours();
    const egg = await seedReadyEgg(other.id);
    const facts = [
      await seedWallFact('interaction.emote', { actor: kid, owner: other, pet: egg, at: NOW - 1 }),
      await seedWallFact('visit.made', { actor: kid, owner: other, pet: egg, at: NOW - 2 }),
    ];
    const petsSeen = async () => {
      const { entries } = await wallOf(phone, { scope: 'clan' });
      return facts.map(({ id }) => entries.find((entry) => entry.id === id)?.carogotchi);
    };
    expect(await petsSeen()).toStrictEqual([wallPet(egg), wallPet(egg)]);
    expect(egg.name, 'control').toBeNull();

    await success(await hatch(await phoneOf('other'), egg.id, 'Nube'));

    const born = wallPet(egg, { name: 'Nube', stage: 'baby' });
    expect(await petsSeen()).toStrictEqual([born, born]);
  });

  it('E08-REQ-14: can be visited, as any other', async () => {
    const { phone, kid, other } = await neighbours();
    const egg = await seedCarogotchi(other.id);
    const fact = await seedWallFact('visit.made', { actor: kid, owner: other, pet: egg });

    expect((await entryWith(phone, fact.id))?.visitable).toBe(true);
  });
});

it('E08-REQ-06: an adult is shown as an adult, whatever the entry is', async () => {
  const { phone, other } = await neighbours();
  const adult = await seedAdult(other.id, { name: 'Junco' });
  const fact = await seedWallFact('carogotchi.hatched', { actor: other, pet: adult });

  expect((await entryWith(phone, fact.id))?.carogotchi).toStrictEqual(wallPet(adult));
  expect(clanDay(NOW), 'control').toBe(fact.clanDay);
});
