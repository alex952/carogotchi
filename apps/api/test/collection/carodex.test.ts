/** `GET /api/carodex`: what a Member has discovered, and their streak (CONTRACTS-5.3.md). */
import { clan } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { success } from '../support/adoption';
import {
  BOTH,
  CATALOGUE,
  expectIndexed,
  expectOnlyRead,
  familyOf,
  MINE,
  mineOf,
  REFUSED,
  refusedPhone,
  speciesAt,
  watched,
} from '../support/carodex';
import {
  bringHome,
  forgetStreak,
  hatch,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
  seedStreak,
  sendToRest,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { snapshot } from '../support/inspect';
import { clanDay } from '../support/seams';
import { AN_UNKNOWN_ID } from '../support/world';
import { DAY, MINUTE, NOW, setUp, type Who } from './setup';

beforeEach(resetDatabase);

describe('who asks', () => {
  it.each(REFUSED)(
    'E05-REQ-61: %s is answered %i %s, by both routes',
    async (who, status, code) => {
      const { world } = await setUp();
      await seedAdult(world.kid.id);
      const phone = await refusedPhone(world, who);
      const before = await snapshot();

      for (const path of BOTH) {
        for (const query of ['', `?memberId=${world.kid.id}`, `?familyId=${world.familyA.id}`]) {
          expect(await answerOf(await phone.get(`${path}${query}`)), path).toBe(
            `${status} ${code}`,
          );
        }
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E05-REQ-61: a session of a temporary PIN reads neither until another PIN is chosen, and then both', async () => {
    const { world } = await setUp();
    await seedAdult(world.kid.id);
    const phone = await refusedPhone(world, 'a Member with a temporary PIN');
    for (const path of BOTH) {
      expect(await answerOf(await phone.get(path)), path).toBe('403 forbidden');
    }

    await success(await phone.post('/api/me/pin/choose', { newPin: '6284' }));

    expect((await mineOf(phone)).discovered).toEqual([]);
    expect((await familyOf(phone)).species).toHaveLength(1);
  });

  it('E05-REQ-61, E05-REQ-59: each role reads their own, and nothing of anybody else', async () => {
    const { world, phoneOf } = await setUp();
    const people: Who[] = ['kid', 'tutor', 'admin', 'other', 'otherTutor'];
    for (const [place, who] of people.entries()) {
      await seedAdult(world[who].id, { species_id: speciesAt(place) });
      await seedStreak(world[who].id, { current: place + 1, last_day: clanDay(NOW) });
    }

    for (const [place, who] of people.entries()) {
      const found = await mineOf(await phoneOf(who));

      expect(found, who).toMatchObject({ memberId: world[who].id, streak: { current: place + 1 } });
      expect(found.discovered, who).toEqual([
        { speciesId: speciesAt(place), discoveredAt: NOW, owned: 1 },
      ]);
    }
  });

  it('E05-REQ-61: a query with the id of another changes nothing, whoever sends it', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id, { species_id: speciesAt(0) });
    await seedAdult(world.other.id, { species_id: speciesAt(1) });
    await seedStreak(world.other.id, { current: 9, last_day: clanDay(NOW) });

    for (const [who, target] of [
      ['kid', world.other.id],
      ['tutor', world.kid.id],
      ['admin', world.kid.id],
      ['admin', world.other.id],
      ['otherTutor', world.other.id],
    ] as const) {
      const phone = await phoneOf(who);
      const plain = await mineOf(phone);
      for (const name of ['memberId', 'member_id', 'member', 'id', 'familyId', 'owner']) {
        expect(await mineOf(phone, `?${name}=${target}`), `${who} ${name}`).toEqual(plain);
      }
    }
  });

  it('E05-REQ-61: there is no route to that of another, for anybody', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const phones = [await phoneOf('kid'), await phoneOf('tutor'), await phoneOf('admin')];

    for (const phone of phones) {
      for (const id of [world.kid.id, world.other.id, AN_UNKNOWN_ID]) {
        for (const path of [`/api/members/${id}/carodex`, `/api/carodex/${id}`]) {
          expect(await answerOf(await phone.get(path)), path).toBe('404 not_found');
        }
      }
    }
  });
});

describe('what has been discovered', () => {
  it('E05-REQ-55, E05-REQ-59: with nothing, it is all empty', async () => {
    const { world, phoneOf } = await setUp();

    const response = await (await phoneOf('kid')).get(MINE);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await success(response)).body).toStrictEqual({
      serverNow: NOW,
      memberId: world.kid.id,
      total: CATALOGUE.length,
      discovered: [],
      streak: { current: 0, nextEggAt: 3 },
    });
    expect(CATALOGUE).toHaveLength(8);
  });

  it('E05-REQ-55, E05-REQ-57, E05-REQ-59: two of one Species, one that rests and an egg', async () => {
    const { world, phoneOf } = await setUp();
    const { kid } = world;
    const [one, another, third] = [speciesAt(5), speciesAt(1), speciesAt(3)];
    // Neither the order in which they are saved nor that in which they arrived is that of their birth.
    await seedAdult(kid.id, {
      species_id: one,
      hatched_at: NOW - 2 * DAY,
      created_at: NOW - 9 * DAY,
    });
    await seedResting(kid.id, NOW - DAY, {
      species_id: one,
      hatched_at: NOW - 5 * DAY,
      created_at: NOW - 6 * DAY,
    });
    await seedBaby(kid.id, { species_id: one, hatched_at: NOW - 3 * DAY });
    await seedCarogotchi(kid.id, { species_id: one });
    await seedResting(kid.id, NOW, { species_id: another, hatched_at: NOW - DAY });
    await seedReadyEgg(kid.id, { species_id: third });
    await seedPendingEgg(kid.id, { content_id: third });

    const { discovered, total } = await mineOf(await phoneOf('kid'));

    expect(total).toBe(CATALOGUE.length);
    expect(discovered).toEqual([
      { speciesId: another, discoveredAt: NOW - DAY, owned: 1 },
      { speciesId: one, discoveredAt: NOW - 5 * DAY, owned: 3 },
    ]);
  });

  it('E05-REQ-59: all of them, in the order of the content', async () => {
    const { world, phoneOf } = await setUp();
    const born = [...CATALOGUE].reverse();
    for (const [index, id] of born.entries()) {
      await seedAdult(world.kid.id, { species_id: id, hatched_at: NOW - (9 - index) * DAY });
    }

    const { discovered } = await mineOf(await phoneOf('kid'));

    expect(discovered.map(({ speciesId }) => speciesId)).toEqual(CATALOGUE);
  });

  it('E05-REQ-55: hatching discovers it, at that instant', async () => {
    const { world, clock, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.kid.id, { species_id: speciesAt(4) });
    const phone = await phoneOf('kid');
    expect((await mineOf(phone)).discovered).toEqual([]);
    clock.advance(7 * MINUTE);

    await success(await hatch(phone, egg.id));
    clock.advance(DAY);

    expect(await mineOf(phone)).toMatchObject({
      serverNow: NOW + 7 * MINUTE + DAY,
      discovered: [{ speciesId: speciesAt(4), discoveredAt: NOW + 7 * MINUTE, owned: 1 }],
    });
  });

  it('E05-REQ-55, E05-REQ-74: resting, coming home and a retirement do not move it', async () => {
    const { world, clock, phoneOf, retire, comeBack } = await setUp();
    const { kid } = world;
    await seedAdult(kid.id, { species_id: speciesAt(0), hatched_at: NOW - 4 * DAY });
    const pet = await seedAdult(kid.id, { species_id: speciesAt(2), hatched_at: NOW - 3 * DAY });
    const phone = await phoneOf('kid');
    const { discovered } = await mineOf(phone);
    expect(discovered).toHaveLength(2);

    await success(await sendToRest(phone, pet.id));
    clock.advance(DAY);
    expect((await mineOf(phone)).discovered, 'it rests').toEqual(discovered);
    await success(await bringHome(phone, pet.id));
    expect((await mineOf(phone)).discovered, 'it is back').toEqual(discovered);
    await success(await sendToRest(phone, pet.id));
    await retire();
    clock.advance(10 * DAY);

    expect((await mineOf(await comeBack())).discovered, 'after a retirement').toEqual(discovered);
  });

  it('E05-REQ-59: `owned` counts them all, also beyond the 200 of the list of Casa', async () => {
    const { world, phoneOf } = await setUp();
    await seedMany(world.kid.id, 205, NOW - DAY, {
      stage: 'adult',
      species_id: speciesAt(1),
      hatched_at: NOW - DAY,
      resting: 1,
      rested_at: NOW,
    });

    expect((await mineOf(await phoneOf('kid'))).discovered).toEqual([
      { speciesId: speciesAt(1), discoveredAt: NOW - DAY, owned: 205 },
    ]);
  });

  it('E05-REQ-59 (PINNED): one that the content does not know is left out, and is no fault', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id, { species_id: 'sin-contenido' });
    await seedAdult(world.kid.id, { species_id: speciesAt(0) });

    const found = await mineOf(await phoneOf('kid'));

    expect(found.total).toBe(CATALOGUE.length);
    expect(found.discovered.map(({ speciesId }) => speciesId)).toEqual([speciesAt(0)]);
  });
});

describe('the streak', () => {
  const { first, every } = clan.streakEggDays;
  const TODAY = clanDay(NOW);
  const YESTERDAY = clanDay(NOW - DAY);

  it('the examples below are those of this content', () => {
    expect([first, every]).toEqual([3, 7]);
  });

  it.each([
    ['today', TODAY, 2, 2],
    ['yesterday', YESTERDAY, 2, 2],
    ['the day before yesterday', clanDay(NOW - 2 * DAY), 2, 0],
    ['a year ago', clanDay(NOW - 365 * DAY), 2, 0],
    // The clock of the server went back.
    ['tomorrow', clanDay(NOW + DAY), 2, 2],
  ])(
    'E05-REQ-59: with the last care %s (%s), %i days are %i',
    async (_, lastDay, days, current) => {
      const { world, phoneOf } = await setUp();
      await seedStreak(world.kid.id, { current: days, last_day: lastDay });

      expect((await mineOf(await phoneOf('kid'))).streak).toEqual({ current, nextEggAt: 3 });
    },
  );

  it.each([
    [1, 1, 3],
    [2, 2, 3],
    [1, 2, 3],
    [1, 3, 7],
    [3, 3, 7],
    [6, 6, 7],
    [7, 7, 14],
    [2, 9, 7],
    [13, 13, 14],
    [14, 14, 21],
  ])(
    'E05-REQ-59: %i in a row, with a best of %i: the next egg at %i',
    async (current, best, at) => {
      const { world, phoneOf } = await setUp();
      await seedStreak(world.kid.id, { current, best, last_day: YESTERDAY });

      expect((await mineOf(await phoneOf('kid'))).streak).toEqual({ current, nextEggAt: at });
    },
  );

  it.each([
    [2, 2, 3],
    [2, 3, 7],
    [13, 13, 7],
    [14, 20, 7],
  ])('E05-REQ-59: broken after %i, with a best of %i: 0, and at %i', async (current, best, at) => {
    const { world, phoneOf } = await setUp();
    await seedStreak(world.kid.id, { current, best, last_day: clanDay(NOW - 2 * DAY) });

    expect((await mineOf(await phoneOf('kid'))).streak).toEqual({ current: 0, nextEggAt: at });
  });

  it('E05-REQ-59: the day is that of the Clan, and it breaks by itself', async () => {
    const { world, clock, phoneOf } = await setUp();
    await seedStreak(world.kid.id, { current: 5, last_day: YESTERDAY });
    const phone = await phoneOf('kid');

    // 23:59 in Madrid, and two minutes later: in UTC it is still the same day.
    clock.advance(11 * 60 * MINUTE - MINUTE);
    expect((await mineOf(phone)).streak.current).toBe(5);
    clock.advance(2 * MINUTE);
    expect((await mineOf(phone)).streak).toEqual({ current: 0, nextEggAt: 7 });
  });

  it('E05-REQ-59: with Carogotchis and no care yet', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await forgetStreak(world.kid.id);

    expect((await mineOf(await phoneOf('kid'))).streak).toEqual({ current: 0, nextEggAt: 3 });
  });
});

describe('a read', () => {
  it('E05-REQ-57: writes nothing', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await seedStreak(world.kid.id, { current: 4, last_day: clanDay(NOW - 5 * DAY) });

    await expectOnlyRead(await phoneOf('kid'), MINE);
  });

  it('E05-REQ-57: looks by Member with the index, in as many queries for one as for forty', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const { phone, asked } = watched(await phoneOf('kid'));
    await mineOf(phone);
    const before = asked.splice(0);
    await expectIndexed(before);

    for (const id of CATALOGUE) {
      await seedMany(world.kid.id, 5, NOW - DAY, { stage: 'adult', species_id: id });
    }
    await mineOf(phone);

    expect(asked).toHaveLength(before.length);
  });

  it('E05-REQ-61: no name and no id reaches the console', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedAdult(world.kid.id);
    const phone = await phoneOf('kid');
    const logs = captureConsole();

    for (const path of BOTH) await phone.get(`${path}?memberId=${world.other.id}`);

    for (const secret of [pet.id, String(pet.name), world.kid.id, 'Bruno', world.other.id]) {
      expect(logs.text()).not.toContain(secret);
    }
  });
});
