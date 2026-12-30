import { limits } from '@caromagotchi/content/data';
import { carogotchiPageSchema } from '@caromagotchi/contracts/clan-view';
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import type { Browser } from '../../../test/support/browser';
import {
  EMPTY,
  FULL,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
  seedUsage,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { snapshot, update } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { AN_UNKNOWN_ID } from '../../../test/support/world';

// The exact answer and who gets it. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);

const DAY = 86_400_000;
const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const;
const look = (phone: Browser, id: string) =>
  phone.get(`/api/carogotchis/${id}`, { 'x-refresh': 'auto' });

/** The answer as it was sent, which must also be that of the contract. */
async function read(phone: Browser, id: string) {
  const response = await look(phone, id);
  expect(response.status).toBe(200);
  const body = await response.json();
  carogotchiPageSchema.parse(body);
  return body as ReturnType<typeof carogotchiPageSchema.parse>;
}

async function codeOf(response: Response): Promise<string> {
  return (await response.json<{ error: { code: string } }>()).error.code;
}

describe('one of another', () => {
  it('E06-REQ-07, 08: has the view without `actions`, its owner and the uses of who looks', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, other, familyB } = world;
    const pet = await seedAdult(other.id, { food: 7000, hygiene: 1000, happiness: 5000 });
    await seedUsage(kid.id, 2, TEST_NOW, 'help');
    await seedUsage(kid.id, 1, TEST_NOW, 'gift');
    await seedUsage(kid.id, 9, TEST_NOW, 'visit');
    await seedUsage(kid.id, 33);
    await seedUsage(kid.id, 4, TEST_NOW - DAY, 'emote');
    await seedUsage(other.id, 3, TEST_NOW, 'help');
    await seedUsage(other.id, 5, TEST_NOW, 'emote');
    const phone = await phoneOf('kid');
    const before = await snapshot();

    expect(await read(phone, pet.id)).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      carogotchi: {
        id: pet.id,
        ownerId: other.id,
        speciesId: pet.species_id,
        stage: 'adult',
        name: 'Brote',
        wellbeing: 'well',
        asleep: false,
        stats: { food: 7000, hygiene: 1000, happiness: 5000, energy: 7200 },
        meters: { food: 5, hygiene: 1, happiness: 4, energy: 5 },
        egg: null,
        hatchReady: false,
        evolveReady: false,
        resting: false,
        version: 1,
      },
      owner: {
        id: other.id,
        displayName: other.display_name,
        avatarId: other.avatar_id,
        family: { id: familyB.id, name: familyB.name },
      },
      interactions: {
        help: {
          used: 2,
          max: limits.help,
          kinds: { feed: 'not_needed', clean: 'ok', cheer: 'ok' },
        },
        gift: { used: 1, max: limits.gift },
        emote: { used: 0, max: limits.emote },
        date: { used: 0, max: limits.date },
      },
      friendships: [],
      crossFamily: true,
    });
    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-08: the helps are of its state at that instant', async () => {
    const { world, phoneOf } = await setUp();
    const phone = await phoneOf('kid');
    const { id } = await seedBaby(world.other.id, FULL);
    const kindsOf = async (petId: string, minutes = 0) => {
      const clock = new TestClock();
      clock.advance(minutes * 60_000);
      return (await read(sameBrowser(phone, { clock }), petId)).interactions?.help.kinds;
    };
    const all = (answer: string) => ({ feed: answer, clean: answer, cheer: answer });

    expect(await kindsOf(id)).toEqual(all('not_needed'));
    expect(await kindsOf(id, 3360)).toEqual(all('ok'));
    expect(await kindsOf((await seedCarogotchi(world.other.id)).id)).toEqual(all('egg'));
    const asleep = await seedBaby(world.other.id, { ...EMPTY, wellbeing: 'sick', asleep: 1 });
    expect(await kindsOf(asleep.id)).toEqual(all('asleep'));
  });
});

describe('who sees it', () => {
  it('E06-REQ-13: one that rests is only for its owner, and one of a retired Member for nobody', async () => {
    const { world, phoneOf } = await setUp();
    const home = await seedAdult(world.kid.id);
    const resting = await seedResting(world.kid.id);
    const gone = await seedAdult(world.retired.id);

    for (const who of EVERYBODY) {
      const phone = await phoneOf(who);
      const isOwner = who === 'kid';
      const { interactions } = await read(phone, home.id);
      expect(interactions === null, who).toBe(isOwner);
      if (isOwner) {
        const own = await read(phone, resting.id);
        expect(own).toMatchObject({ interactions: null, carogotchi: { resting: true } });
        expect(own.carogotchi).not.toHaveProperty('actions');
      } else {
        expect(await codeOf(await look(phone, resting.id)), who).toBe('not_found');
      }
      for (const id of [gone.id, AN_UNKNOWN_ID, 'no-uuid']) {
        expect(await codeOf(await look(phone, id)), who).toBe('not_found');
      }
    }
  });

  it.each([
    ['its owner is retired', 'retired'],
    ['it goes to rest', 'rests'],
  ])('E06-REQ-13: is not found if %s after the permission', async (_name, what) => {
    const { world, phoneOf } = await setUp();
    const { id } = await seedAdult(world.other.id);
    const { store } = hookedStore({
      read: () =>
        what === 'retired'
          ? retiredByAdmin(world, world.other.id)
          : update('carogotchis', id, { resting: 1, rested_at: TEST_NOW }),
    });

    const response = await look(sameBrowser(await phoneOf('admin'), { store }), id);

    expect([response.status, await codeOf(response)]).toEqual([404, 'not_found']);
  });
});
