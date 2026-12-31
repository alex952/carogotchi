/** `GET /api/carogotchis/{id}`: one Carogotchi, whose it is and the uses of today of whoever asks. */
import { beforeEach, describe, expect, it } from 'vitest';
import { clockOf, DAY, NOW, overtaken, reading, setUp } from '../collection/setup';
import { answerOf, sameBrowser } from '../support/admin';
import { success } from '../support/adoption';
import { MINUTE } from '../support/care';
import { expectOnlyRead } from '../support/carodex';
import {
  type CarogotchiSeed,
  EMPTY,
  FULL,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { snapshot, update } from '../support/inspect';
import { createD1Store, dailyUsage, readRosterMember } from '../support/seams';
import { LIMITS, pageOf, pagePath, personOf } from '../support/social';

beforeEach(resetDatabase);

const SICK = { wellbeing: 'sick', ...EMPTY } as const;
const HOUR = 60 * MINUTE;

const kinds = <Answer>(answer: Answer) => ({ feed: answer, clean: answer, cheer: answer });

/** Somebody of the other Family has that baby, which the kid looks at. */
async function looking(seed: CarogotchiSeed = {}) {
  const context = await setUp();
  const pet = await seedBaby(context.world.other.id, seed);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

describe('what goes out', () => {
  it('E06-REQ-07, E06-REQ-08, D-E06-13: the whole answer, and nothing else', async () => {
    const { world, pet, phone } = await looking({ ...SICK, name: 'Musgo', version: 12 });
    const { other, familyB } = world;
    await update('members', other.id, { avatar_id: 'avatar-5' });

    const response = await phone.get(pagePath(pet.id));

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await success(response)).body).toStrictEqual({
      serverNow: NOW,
      memberId: world.kid.id,
      carogotchi: {
        id: pet.id,
        ownerId: other.id,
        speciesId: pet.species_id,
        stage: 'baby',
        name: 'Musgo',
        wellbeing: 'sick',
        asleep: false,
        stats: EMPTY,
        meters: EMPTY,
        egg: null,
        hatchReady: false,
        evolveReady: false,
        resting: false,
        version: 12,
      },
      owner: {
        ...personOf(other),
        avatarId: 'avatar-5',
        family: { id: familyB.id, name: familyB.name },
      },
      interactions: {
        help: { used: 0, max: 3, kinds: kinds('ok') },
        gift: { used: 0, max: 1 },
        emote: { used: 0, max: 5 },
        date: { used: 0, max: 1 },
      },
      // Who looks has none at home.
      friendships: [],
      crossFamily: true,
    });
  });

  it.each<[string, (id: string) => ReturnType<typeof seedCarogotchi>]>([
    ['an egg', (id) => seedCarogotchi(id)],
    ['an egg that can hatch', (id) => seedReadyEgg(id)],
    ['an adult asleep', (id) => seedAdult(id, { asleep: 1, energy: 100 })],
    ['a baby', (id) => seedBaby(id, { last_updated_at: NOW - 100 * MINUTE })],
  ])('E06-REQ-07: %s is as its own reading says, without `actions`', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seed(world.other.id);

    const { carogotchi } = await pageOf(await phoneOf('kid'), pet.id);

    expect(carogotchi).not.toHaveProperty('actions');
    expect(carogotchi).toStrictEqual((await reading(pet.id, NOW))?.carogotchi);
  });

  it('E06-REQ-07: of the same Family, the same', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id);

    const page = await pageOf(await phoneOf('tutor'), pet.id);

    expect(page.memberId).toBe(world.tutor.id);
    expect(page.owner).toEqual({
      ...personOf(world.kid),
      family: { id: world.familyA.id, name: world.familyA.name },
    });
    expect(page.interactions).not.toBeNull();
  });

  it('E06-REQ-05, E06-REQ-07: one that became sick and that nobody has saved', async () => {
    const { pet, phone } = await looking({ last_updated_at: NOW - 3400 * MINUTE });
    const before = await snapshot();

    const { carogotchi, interactions } = await pageOf(phone, pet.id);

    expect(carogotchi).toMatchObject({ wellbeing: 'sick', version: 1 });
    expect(interactions?.help.kinds).toEqual(kinds('ok'));
    const after = await snapshot();
    expect(after.carogotchis).toEqual(before.carogotchis);
    expect(after.activity).toEqual([]);
  });

  it('E06-REQ-07: writes nothing', async () => {
    const { pet, phone } = await looking({ last_updated_at: NOW - 3400 * MINUTE });

    await expectOnlyRead(phone, pagePath(pet.id));
  });
});

describe('one’s own', () => {
  it.each<[string, (id: string) => ReturnType<typeof seedCarogotchi>, boolean]>([
    ['at home', (id) => seedAdult(id), false],
    ['that rests', (id) => seedResting(id), true],
    ['an egg', (id) => seedCarogotchi(id), false],
  ])('E06-REQ-10: %s: without uses, and without `actions`', async (_, seed, resting) => {
    const { world, phoneOf } = await setUp();
    const pet = await seed(world.kid.id);
    await seedUsage(world.kid.id, 2, NOW, 'help');

    const page = await pageOf(await phoneOf('kid'), pet.id);

    expect(page).toMatchObject({ interactions: null, friendships: [], crossFamily: false });
    expect(page.carogotchi).toMatchObject({ id: pet.id, resting });
    expect(page.carogotchi).not.toHaveProperty('actions');
    expect(page.owner).toEqual({
      ...personOf(world.kid),
      family: { id: world.familyA.id, name: world.familyA.name },
    });
  });
});

describe('the uses of today', () => {
  const used = async (phone: Parameters<typeof pageOf>[0], id: string) => {
    const { interactions } = await pageOf(phone, id);
    return [interactions?.help.used, interactions?.gift.used, interactions?.emote.used];
  };

  it('E06-REQ-08: are those of whoever looks, each in its place', async () => {
    const { world, pet, phone, phoneOf } = await looking();
    const { kid, tutor, other } = world;
    for (const [type, count] of [
      ['help', 2],
      ['gift', 1],
      ['emote', 4],
      ['visit', 17],
      ['command', 99],
    ] as const) {
      await seedUsage(kid.id, count, NOW, type);
    }
    await seedUsage(other.id, 3, NOW, 'help');
    await seedUsage(other.id, 5, NOW, 'emote');
    await seedUsage(tutor.id, 1, NOW, 'help');

    expect(await used(phone, pet.id)).toEqual([2, 1, 4]);
    expect(await used(await phoneOf('tutor'), pet.id)).toEqual([1, 0, 0]);
    expect(await used(await phoneOf('otherTutor'), pet.id)).toEqual([0, 0, 0]);
  });

  it('E06-REQ-08, E06-REQ-09: with what the content allows, and no word of the visits', async () => {
    const { pet, phone } = await looking();

    const { interactions } = await pageOf(phone, pet.id);

    expect(interactions?.help.max).toBe(LIMITS.help);
    expect(interactions?.gift.max).toBe(LIMITS.gift);
    expect(interactions?.emote.max).toBe(LIMITS.emote);
    expect(interactions?.date?.max).toBe(LIMITS.date);
    expect(Object.keys(interactions ?? {}).sort()).toEqual(['date', 'emote', 'gift', 'help']);
  });

  it('E06-REQ-08: only those of the Clan day, which changes at midnight in Madrid', async () => {
    const { world, pet, phone } = await looking();
    await seedUsage(world.kid.id, 3, NOW - DAY, 'help');
    await seedUsage(world.kid.id, 1, NOW, 'help');
    await seedUsage(world.kid.id, 2, NOW + DAY, 'help');

    // `NOW` is at 12:00 UTC, 13:00 in Madrid: midnight there is 11 hours later.
    expect(await used(phone, pet.id)).toEqual([1, 0, 0]);
    expect(await used(clockOf(phone, 11 * HOUR - 1), pet.id)).toEqual([1, 0, 0]);
    expect(await used(clockOf(phone, 11 * HOUR), pet.id)).toEqual([2, 0, 0]);
  });

  it('E06-REQ-08: do not change which help it would accept', async () => {
    const { world, pet, phone } = await looking(SICK);
    await seedUsage(world.kid.id, LIMITS.help, NOW, 'help');

    expect((await pageOf(phone, pet.id)).interactions?.help).toEqual({
      used: 3,
      max: 3,
      kinds: kinds('ok'),
    });
  });

  it('E06-REQ-08: `dailyUsage` has the five, 0 without a row', async () => {
    const { world } = await setUp();
    const store = createD1Store(testEnv.DB);
    const day = '2026-01-15';
    expect(await dailyUsage(store, world.kid.id, day)).toEqual({
      help: 0,
      gift: 0,
      emote: 0,
      visit: 0,
      date: 0,
    });

    await seedUsage(world.kid.id, 7, NOW, 'visit');
    await seedUsage(world.kid.id, 400, NOW);
    expect(await dailyUsage(store, world.kid.id, day)).toEqual({
      help: 0,
      gift: 0,
      emote: 0,
      visit: 7,
      date: 0,
    });
  });
});

it.each<[string, (id: string) => ReturnType<typeof seedCarogotchi>]>([
  ['an egg', (id) => seedCarogotchi(id)],
  ['a baby', (id) => seedBaby(id)],
  ['an adult', (id) => seedAdult(id)],
])('E06-REQ-08: %s of another has the uses of whoever looks, in either Family', async (_, seed) => {
  const { world, phoneOf } = await setUp();
  await seedUsage(world.kid.id, 1, NOW, 'emote');
  const phone = await phoneOf('kid');

  for (const owner of [world.other, world.tutor]) {
    const { interactions } = await pageOf(phone, (await seed(owner.id)).id);
    expect(interactions).toMatchObject({
      help: { used: 0 },
      gift: { used: 0 },
      emote: { used: 1 },
    });
  }
});

describe('which help it would accept', () => {
  it.each<[string, CarogotchiSeed, ReturnType<typeof kinds<string>>]>([
    ['one that is well and full', FULL, kinds('not_needed')],
    ['one that is sick and full', { wellbeing: 'sick', ...FULL }, kinds('ok')],
    ['one that sleeps', { ...SICK, asleep: 1 }, kinds('asleep')],
    [
      'one that is sad',
      { wellbeing: 'sad', sad_since: NOW, food: 7000, hygiene: 1000, happiness: 5000 },
      { feed: 'not_needed', clean: 'ok', cheer: 'ok' },
    ],
  ])('E06-REQ-08: %s', async (_, seed, expected) => {
    const { pet, phone } = await looking(seed);

    expect((await pageOf(phone, pet.id)).interactions?.help.kinds).toEqual(expected);
  });

  it('E06-REQ-08: an egg, none', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedCarogotchi(world.other.id);

    const { interactions } = await pageOf(await phoneOf('kid'), egg.id);

    expect(interactions?.help.kinds).toEqual(kinds('egg'));
  });

  it('E06-REQ-08: as it is now, and not as it was saved', async () => {
    const hungry = await looking({ last_updated_at: NOW - 600 * MINUTE });
    expect((await pageOf(hungry.phone, hungry.pet.id)).interactions?.help.kinds.feed).toBe('ok');
    await resetDatabase();

    // It has slept enough: it woke up by itself, and is hungry.
    const woken = await looking({ asleep: 1, energy: 7000, last_updated_at: NOW - DAY });
    expect((await pageOf(woken.phone, woken.pet.id)).interactions?.help.kinds.feed).toBe('ok');
  });
});

describe('between the permission and the read', () => {
  /** The same phone, and what happens once its request has read the Carogotchi for the first time. */
  const meanwhile = (phone: Parameters<typeof pageOf>[0], read: () => Promise<unknown>) =>
    overtaken(phone, async () => undefined, true, read).phone;

  it.each(['kid', 'admin'] as const)(
    'E06-REQ-13: the owner is retired: not_found for %s',
    async (who) => {
      const { world, pet, phoneOf, retire } = await looking();
      let happened = false;
      const phone = meanwhile(await phoneOf(who), async () => {
        await retire(world.other.id);
        happened = true;
      });

      expect(await answerOf(await phone.get(pagePath(pet.id)))).toBe('404 not_found');
      expect(happened).toBe(true);
    },
  );

  it.each(['kid', 'admin'] as const)(
    'E06-REQ-13: it goes to rest: not_found for %s, and still there for its owner',
    async (who) => {
      const { world, phoneOf } = await setUp();
      await seedAdult(world.other.id);
      const pet = await seedAdult(world.other.id);
      const own = await phoneOf('other');
      const phone = meanwhile(await phoneOf(who), async () =>
        success(await sendToRest(own, pet.id)),
      );

      expect(await answerOf(await phone.get(pagePath(pet.id)))).toBe('404 not_found');
      expect((await pageOf(own, pet.id)).carogotchi.resting).toBe(true);
    },
  );

  it('E06-REQ-10: one’s own goes to rest: it is still read', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const pet = await seedAdult(world.kid.id);
    const own = await phoneOf('kid');
    const phone = meanwhile(own, async () => success(await sendToRest(own, pet.id)));

    const page = await pageOf(phone, pet.id);

    expect(page.carogotchi).toMatchObject({ resting: true, version: 2 });
    expect(page.interactions).toBeNull();
  });

  it('E06-REQ-07: it changes: the answer is all of the same instant', async () => {
    const { pet, phone } = await looking(SICK);
    const changed = meanwhile(phone, () =>
      update('carogotchis', pet.id, { ...FULL, wellbeing: 'well', version: 2 }),
    );

    const { carogotchi, interactions } = await pageOf(changed, pet.id);

    expect(carogotchi).toMatchObject({ wellbeing: 'well', version: 2 });
    expect(interactions?.help.kinds).toEqual(kinds('not_needed'));
  });
});

it('E06-REQ-13: `readRosterMember` knows an active Member and nobody else', async () => {
  const { world } = await setUp();
  const store = createD1Store(testEnv.DB);

  expect(await readRosterMember(store, world.other.id)).toEqual({
    ...personOf(world.other),
    family: { id: world.familyB.id, name: world.familyB.name },
  });
  expect(await readRosterMember(store, world.retired.id)).toBeNull();
  expect(await readRosterMember(store, 'nope')).toBeNull();
});

it('E06-REQ-08: `serverNow` is that of the request', async () => {
  const { pet, phone } = await looking();
  const later = sameBrowser(phone, { clock: clockOf(phone, 5 * MINUTE).app.clock });

  expect((await pageOf(later, pet.id)).serverNow).toBe(NOW + 5 * MINUTE);
});
