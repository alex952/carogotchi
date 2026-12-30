/** Who may do what with one that rests, and who sees it: the table «Who is refused» and the lists. */
import { memberCarogotchisSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { everything, listed, success } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import {
  bringHome,
  DAILY_MAX,
  evolve,
  hatch,
  listMine,
  listPetsOf,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedMany,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW as L } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal } from '../support/inspect';
import { createD1Store, listCarogotchisOf } from '../support/seams';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID, expectOk, withPass } from '../support/world';
import { ALL_RESTING, DAY, HOME_MAX, reading, setUp, type Who } from './setup';

beforeEach(resetDatabase);

type Send = (phone: Browser, id: string) => Promise<Response>;

/** Every route with a Carogotchi. */
const ROUTES: readonly (readonly [string, Send])[] = [
  ['care', (phone, id) => takeCare(phone, id, 'feed')],
  ['hatch', (phone, id) => hatch(phone, id)],
  ['evolve', (phone, id) => evolve(phone, id)],
  ['rest', (phone, id) => sendToRest(phone, id)],
  ['come-home', (phone, id) => bringHome(phone, id)],
  ['rename', (phone, id) => renamePet(phone, id)],
];
const OF_THE_OWNER = ROUTES.filter(([name]) => name !== 'rename');

const OTHERS: readonly (readonly [string, Who])[] = [
  ['the family admin of their Family', 'tutor'],
  ['the clan admin', 'admin'],
  ['a Member of another Family', 'other'],
  ['the family admin of another Family', 'otherTutor'],
];

/** The kid with one at home and one that rests; the retired Member, with one of each too. */
async function people() {
  const context = await setUp();
  const { kid, retired } = context.world;
  const atHome = await seedAdult(kid.id, { created_at: L - 2000 });
  const second = await seedAdult(kid.id, { created_at: L - 1000 });
  const resting = await seedResting(kid.id);
  const gone = [await seedAdult(retired.id), await seedResting(retired.id)];
  return { ...context, atHome, second, resting, gone };
}

/** An error without its `requestId`, which is different in each one. */
async function told(response: Response) {
  const { error } = (await response.json()) as { error: Record<string, unknown> };
  const { requestId: _, ...rest } = error;
  return { status: response.status, ...rest };
}

describe.each(ROUTES)('«%s» on one that rests', (_name, send) => {
  it.each(OTHERS)('E05-REQ-07, E05-REQ-12: for %s it does not exist', async (_, who) => {
    const { phoneOf, resting } = await people();
    const phone = await phoneOf(who);
    const before = await snapshot();

    const answer = await told(await send(phone, resting.id));

    expect(answer).toEqual({ status: 404, code: 'not_found' });
    expect(answer, 'as one that never was').toEqual(await told(await send(phone, AN_UNKNOWN_ID)));
    expect(await snapshot()).toEqual(before);
  });

  it('E05-REQ-12: without a session, or with only the pass of the device, unauthenticated', async () => {
    const { world, resting, atHome } = await people();
    const device = newBrowser();
    await withPass(device, world.familyA.id, world.codeA.id);

    for (const phone of [newBrowser(), device]) {
      for (const id of [resting.id, atHome.id, AN_UNKNOWN_ID, 'nope']) {
        expect(await answerOf(await send(phone, id)), id).toBe('401 unauthenticated');
      }
    }
  });

  it('E05-REQ-12: with a temporary PIN it is forbidden, also on their own', async () => {
    const { world, resting } = await people();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);
    await seedAdult(fresh.id);
    const own = [await seedAdult(fresh.id), await seedResting(fresh.id)].map(({ id }) => id);
    const before = await everything();

    for (const id of [...own, resting.id, AN_UNKNOWN_ID]) {
      expect(await answerOf(await send(phone, id)), id).toBe('403 forbidden');
    }

    expect(await everything()).toEqual(before);
  });

  it.each(['kid', 'admin', 'otherTutor'] as const)(
    'E05-REQ-12: for %s one that is not there, or is of a retired Member, is not_found',
    async (who) => {
      const { phoneOf, gone } = await people();
      const phone = await phoneOf(who);
      const before = await snapshot();

      for (const id of [AN_UNKNOWN_ID, 'nope', ...gone.map((pet) => pet.id)]) {
        expect(await answerOf(await send(phone, id)), id).toBe('404 not_found');
      }

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe.each(OF_THE_OWNER)('«%s» on one of another that is at home', (_name, send) => {
  it.each(OTHERS)('E05-REQ-12 (INV-7): for %s it is forbidden', async (_, who) => {
    const { phoneOf, atHome } = await people();
    const phone = await phoneOf(who);
    const before = await snapshot();

    expect(await answerOf(await send(phone, atHome.id))).toBe('403 forbidden');

    expect(await snapshot()).toEqual(before);
  });
});

describe('renaming one that rests, as an administrator (D-E05-20)', () => {
  it.each(['tutor', 'admin'] as const)(
    'E05-REQ-07: not_found for the %s before the PIN, the screen and the limit of the day',
    async (who) => {
      const { world, resting, atHome } = await people();
      const phone = newBrowser();
      await signInAs(phone, world[who], world.codeA.id, 'stale');
      await seedUsage(world[who].id, DAILY_MAX);
      expect(await answerOf(await renamePet(phone, atHome.id)), 'control').toBe('403 pin_required');

      expect(await answerOf(await renamePet(phone, resting.id))).toBe('404 not_found');
      expect(await answerOf(await renamePet(phone, resting.id, 'Musgo', world.other.id))).toBe(
        '404 not_found',
      );
    },
  );

  it('E05-REQ-07: they can again once it is home', async () => {
    const { phoneOf, resting } = await people();
    const admin = await phoneOf('admin');
    await success(await bringHome(await phoneOf('kid'), resting.id));

    expect(await answerOf(await renamePet(admin, resting.id))).toBe('200');
  });
});

/** The ids and who rests, in the order of the answer. */
const lines = (pets: readonly { id: string; resting: boolean }[]) =>
  pets.map(({ id, resting }) => [id, resting] as const);

const listOf = async (phone: Browser, memberId: string) =>
  (await expectOk(await listPetsOf(phone, memberId), memberCarogotchisSchema)).carogotchis;

describe('the list of my own', () => {
  it('E05-REQ-15: those at home and then those that rest, each group by arrival', async () => {
    const { world, phoneOf } = await setUp();
    const [r1, h1, r2, h2, h3, r3] = (
      await seedInOrder(world.kid.id, [
        (id, seed) => seedResting(id, L, seed),
        seedAdult,
        (id, seed) => seedResting(id, L - DAY, seed),
        seedCarogotchi,
        seedBaby,
        (id, seed) => seedResting(id, L - 2 * DAY, seed),
      ])
    ).map(({ id }) => id);
    await seedAdult(world.other.id);

    const { body } = await success(await listMine(await phoneOf('kid')));

    expect(Object.keys(body).sort()).toEqual(
      ['canAdopt', 'carogotchis', 'homeMax', 'memberId', 'pendingEggs', 'serverNow'].sort(),
    );
    expect(body.homeMax).toBe(HOME_MAX);
    const pets = body.carogotchis as { id: string; resting: boolean; actions: object }[];
    expect(lines(pets)).toEqual([
      [h1, false],
      [h2, false],
      [h3, false],
      [r1, true],
      [r2, true],
      [r3, true],
    ]);
    for (const pet of pets.slice(3)) expect(pet.actions).toEqual(ALL_RESTING);
    expect(pets[0]?.actions).toMatchObject({ feed: 'not_needed' });
  });

  it('E05-REQ-15: with the same instant of arrival, by id in both groups', async () => {
    const { world, phoneOf } = await setUp();
    const home = [await seedAdult(world.kid.id), await seedAdult(world.kid.id)];
    home.push(await seedAdult(world.kid.id));
    const resting = [await seedResting(world.kid.id), await seedResting(world.kid.id)];
    resting.push(await seedResting(world.kid.id));
    const sorted = (pets: { id: string }[]) => pets.map(({ id }) => id).sort();

    const { carogotchis } = await listed(await phoneOf('kid'));

    expect(carogotchis.map(({ id }) => id)).toEqual([...sorted(home), ...sorted(resting)]);
  });

  it('E05-REQ-15: neither the state nor when it went to rest changes the order', async () => {
    const { world, phoneOf } = await setUp();
    const pets = await seedInOrder(world.kid.id, [
      seedAdult,
      (id, seed) => seedAdult(id, { ...seed, food: 0, wellbeing: 'sick' }),
      (id, seed) => seedAdult(id, { ...seed, asleep: 1 }),
    ]);
    const [one, two, three] = pets.map(({ id }) => id);
    const phone = await phoneOf('kid');
    const order = async () => lines((await listed(phone)).carogotchis);
    expect(await order()).toEqual([
      [one, false],
      [two, false],
      [three, false],
    ]);

    await success(await sendToRest(phone, String(two)));
    phone.app.clock.advance(1000);
    await success(await sendToRest(phone, String(one)));

    expect(await order()).toEqual([
      [three, false],
      [one, true],
      [two, true],
    ]);
  });

  it('E05-REQ-15: 200 at most, leaving out the newest of those that rest', async () => {
    const { world, phoneOf } = await setUp();
    const resting = await seedMany(world.kid.id, 201, L - 10 * DAY, {
      stage: 'adult',
      resting: 1,
      rested_at: L,
    });
    // The newest of all, and still the first ones.
    const home = await seedMany(world.kid.id, 3, L - DAY, { stage: 'adult' });

    const { carogotchis } = await listed(await phoneOf('kid'));

    expect(carogotchis.map(({ id }) => id)).toEqual([...home, ...resting.slice(0, 197)]);
  });
});

describe('the list of a Member', () => {
  it.each(OTHERS)('E05-REQ-07: %s sees only those at home', async (_, who) => {
    const { world, phoneOf, atHome, second } = await people();
    const phone = await phoneOf(who);

    const pets = await listOf(phone, world.kid.id);

    expect(lines(pets)).toEqual([
      [atHome.id, false],
      [second.id, false],
    ]);
    for (const pet of pets) expect(pet).not.toHaveProperty('actions');
  });

  it('E05-REQ-07, E05-REQ-15: oneself sees them all, in the order of the own list, without `actions`', async () => {
    const { world, phoneOf, atHome, second, resting } = await people();
    const phone = await phoneOf('kid');

    const pets = await listOf(phone, world.kid.id);

    expect(lines(pets)).toEqual([
      [atHome.id, false],
      [second.id, false],
      [resting.id, true],
    ]);
    for (const pet of pets) expect(pet).not.toHaveProperty('actions');
  });

  it('E05-REQ-07: goes out of it on resting, and is back on coming home', async () => {
    const { world, phoneOf, atHome, second } = await people();
    const [own, other] = [await phoneOf('kid'), await phoneOf('other')];
    const seen = async () => (await listOf(other, world.kid.id)).map(({ id }) => id);

    await success(await sendToRest(own, atHome.id));
    expect(await seen()).toEqual([second.id]);

    await success(await bringHome(own, atHome.id));
    expect(await seen()).toEqual([atHome.id, second.id]);
  });

  it('E05-REQ-07: those that rest do not take the place of those at home in the 200', async () => {
    const { world, phoneOf } = await setUp();
    await seedMany(world.kid.id, 201, L - 10 * DAY, { stage: 'adult', resting: 1, rested_at: L });
    const home = await seedMany(world.kid.id, 2, L - DAY, { stage: 'adult' });

    const pets = await listOf(await phoneOf('other'), world.kid.id);

    expect(pets.map(({ id }) => id)).toEqual(home);
  });

  it('E05-REQ-07: reading writes nothing', async () => {
    const { world, phoneOf } = await people();
    const [own, other] = [await phoneOf('kid'), await phoneOf('other')];
    await listed(own);
    await listOf(other, world.kid.id);
    const before = await snapshotExceptRenewal();

    await listed(own);
    await listOf(own, world.kid.id);
    await listOf(other, world.kid.id);

    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('what other modules read (PINNED)', () => {
  it('E05-REQ-07: leaves out who rests, also by its id', async () => {
    const { world, atHome, second, resting } = await people();

    const found = await listCarogotchisOf(createD1Store(testEnv.DB), world.kid.id, L);

    expect(found.map(({ carogotchi }) => carogotchi.id)).toEqual([atHome.id, second.id]);
    expect(await reading(resting.id, L)).toBeNull();
    expect((await reading(atHome.id, L))?.carogotchi.id).toBe(atHome.id);
  });
});
