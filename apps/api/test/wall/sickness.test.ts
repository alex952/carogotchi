/** «ha enfermado», only while it is (CONTRACTS-8.1.md, R272 to R277; D-E08-16). */
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { EMPTY, seedAdult, seedBaby, sendToRest, takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { MINUTE, phoneAt, seedNeglectedPet, seedSickness } from '../support/metrics';
import { clanDay, startOfClanDay } from '../support/seams';
import { gifted, helped, seedSick, sendGift, sendHelp } from '../support/social';
import { cursorAt, everyPage, seedWallFact, wallOf } from '../support/wall';
import { DAY } from '../support/world';
import {
  everyId,
  firstIds,
  idFrom,
  idsOf,
  NOW,
  neighbours,
  SCOPES,
  SECOND,
  SICK,
  sickEntry,
  sickIdOf,
} from './setup';

beforeEach(resetDatabase);

/** The sicknesses that somebody reads in the Clan, whole. */
const sicknesses = async (phone: Browser) =>
  (await everyPage(phone, 'clan')).flat().filter(({ type }) => type === SICK);

/** Brisa has its four stats at 7200 at `NOW`, and nobody goes near it. */
async function leftAlone() {
  const context = await neighbours();
  // That of who reads is out of it, or it would fall sick too.
  await update('carogotchis', context.mine.id, { resting: 1, rested_at: NOW, stage: 'adult' });
  const { clock, phoneOf, pet, other } = context;
  const FELL = NOW + 3360 * MINUTE;
  return {
    ...context,
    FELL,
    whole: sickEntry(pet, other, FELL),
    goTo: (minutes: number) => clock.advance(NOW + minutes * MINUTE - clock.now()),
    seenBy: async (who: Parameters<typeof phoneOf>[0]) => sicknesses(await phoneOf(who)),
  };
}

describe('the table of moments (R272 to R274)', () => {
  it('E08-REQ-10: from the minute in which it falls sick, the same one until it is healed', async () => {
    const { goTo, seenBy, whole, phoneOf } = await leftAlone();

    for (const minutes of [0, 1441, 1920, 3359]) {
      goTo(minutes);
      expect(await seenBy('kid'), `${minutes}`).toEqual([]);
    }
    for (const minutes of [3360, 4320, 9000]) {
      goTo(minutes);
      expect(await seenBy('kid'), `${minutes}`).toStrictEqual([whole]);
      expect((await wallOf(await phoneOf('other'), { scope: 'family' })).entries).toStrictEqual([
        { ...whole, visitable: false },
      ]);
    }
    expect(await rows('activity'), 'and nobody has saved anything').toEqual([]);
  });

  it('E08-REQ-10, E08-REQ-11: saved by its owner, who does not heal it, it is the same one, once', async () => {
    const { goTo, seenBy, whole, phoneOf, pet } = await leftAlone();
    goTo(4320);
    const before = await seenBy('kid');

    await success(await takeCare(await phoneOf('other'), pet.id, 'clean'));

    expect((await rows('activity')).map(({ id }) => id)).toContain(whole.id);
    expect(await seenBy('kid')).toStrictEqual(before);
    expect(before).toStrictEqual([whole]);
    goTo(5000);
    expect(await seenBy('admin')).toStrictEqual([whole]);
  });

  it('E08-REQ-10: healed by its owner, nobody reads it again', async () => {
    const { goTo, seenBy, phoneOf, pet, whole } = await leftAlone();
    goTo(3400);
    expect(await seenBy('kid')).toStrictEqual([whole]);

    await success(await takeCare(await phoneOf('other'), pet.id, 'heal'));

    expect(
      (await rows('activity')).map(({ id }) => id),
      'it is saved',
    ).toContain(whole.id);
    for (const who of ['kid', 'admin', 'other', 'otherTutor'] as const) {
      for (const scope of SCOPES) expect(await everyId(await phoneOf(who), scope)).toEqual([]);
    }
  });

  it('E08-REQ-10: healed by the third help, which is there with the other two', async () => {
    const { goTo, seenBy, phoneOf, pet, whole } = await leftAlone();
    goTo(3400);
    const phone = await phoneOf('kid');
    for (const kind of ['feed', 'clean'] as const) {
      await helped(await sendHelp(phone, pet.id, kind));
      expect(await seenBy('kid')).toStrictEqual([whole]);
    }

    await helped(await sendHelp(phone, pet.id, 'cheer'));

    expect((await rows('activity')).map(({ type }) => type)).toContain('carogotchi.recovered');
    for (const scope of SCOPES) {
      const { entries } = await wallOf(phone, { scope });
      expect(entries.map(({ type }) => type)).toEqual(Array(3).fill('interaction.help'));
      expect(entries.map(({ detail }) => detail.kind).sort()).toEqual(['cheer', 'clean', 'feed']);
    }
  });

  it('E08-REQ-10: healed by a gift, which is there', async () => {
    const { goTo, phoneOf, pet, kid } = await leftAlone();
    goTo(3400);
    await seedStack(kid.id, 'tirita', 1);
    const phone = await phoneOf('kid');

    await gifted(await sendGift(phone, pet.id, 'tirita'));

    for (const scope of SCOPES) {
      const { entries } = await wallOf(phone, { scope });
      expect(entries.map(({ type }) => type)).toEqual(['interaction.gift']);
    }
  });

  it('E08-REQ-10: when it falls sick again, there is only the new one', async () => {
    const { clock, goTo, phoneOf, pet, other, whole } = await leftAlone();
    goTo(3400);
    await success(await takeCare(await phoneOf('other'), pet.id, 'heal'));
    const healedAt = clock.now();
    goTo(3400 + 4000);

    const [again, ...more] = await sicknesses(await phoneOf('kid'));

    expect(more).toEqual([]);
    expect(again?.id).not.toBe(whole.id);
    const at = Number(again?.id.split(':')[2]);
    expect(at).toBeGreaterThan(healedAt);
    expect(at).toBeLessThanOrEqual(clock.now());
    expect(again).toStrictEqual(sickEntry(pet, other, at));

    // Also once it is saved: two are stored now, and the latest is the one.
    await success(await takeCare(await phoneOf('other'), pet.id, 'clean'));
    const stored = (await rows('activity')).filter(({ type }) => type === SICK);
    expect(stored).toHaveLength(2);
    expect(await sicknesses(await phoneOf('kid'))).toStrictEqual([again]);
  });
});

describe('which of those that are saved (R273)', () => {
  it.each(['the latest one saved last', 'the latest one saved first'])(
    'E08-REQ-10: the one that happened last: %s',
    async (order) => {
      const { phone, other } = await neighbours();
      const sick = await seedSick(other.id, { name: 'Junco' });
      const instants = [NOW - 9 * DAY, NOW - 5 * DAY, NOW - 2 * DAY];
      if (order.endsWith('first')) instants.reverse();
      for (const at of instants) await seedWallFact(SICK, { owner: other, pet: sick, at });

      expect(await sicknesses(phone)).toStrictEqual([sickEntry(sick, other, NOW - 2 * DAY)]);
    },
  );

  it('E08-REQ-10: each one has its own', async () => {
    const { phone, world, kid, other } = await neighbours();
    const [one, two, three] = [
      await seedSick(other.id, { name: 'Junco' }),
      await seedSick(world.otherTutor.id, { name: 'Nube' }),
      await seedNeglectedPet(kid.id, NOW - 3 * MINUTE),
    ];
    await seedWallFact(SICK, { owner: other, pet: one, at: NOW - 2 * MINUTE });
    await seedWallFact(SICK, { owner: world.otherTutor, pet: two, at: NOW - 4 * MINUTE });

    expect(await sicknesses(phone)).toStrictEqual([
      sickEntry(one, other, NOW - 2 * MINUTE),
      sickEntry(three, kid, NOW - 3 * MINUTE, { visitable: false }),
      sickEntry(two, world.otherTutor, NOW - 4 * MINUTE),
    ]);
    // By the Family of its owner, and by nobody else.
    expect(await everyId(phone, 'family')).toEqual([sickIdOf(three, NOW - 3 * MINUTE)]);
  });

  it.each(['well', 'sad'] as const)(
    'E08-REQ-10: none of one that is %s, whatever is stored',
    async (wellbeing) => {
      const { phone, other } = await neighbours();
      const seed = wellbeing === 'sad' ? { ...EMPTY, sad_since: NOW } : {};
      const pet = await seedBaby(other.id, { ...seed, wellbeing });
      await seedSickness(pet.id, other, NOW - DAY);
      await seedSickness(pet.id, other, NOW - 3 * DAY, NOW - 2 * DAY);

      for (const scope of SCOPES) expect(await everyId(phone, scope)).toEqual([]);
    },
  );

  it('E08-REQ-10 (R275): none of one that is sick in its row and nothing says since when', async () => {
    const { phone, other } = await neighbours();
    await seedSick(other.id);

    for (const scope of SCOPES) expect(await everyId(phone, scope)).toEqual([]);
  });

  it('E08-REQ-10: asleep it is sick all the same', async () => {
    const { phone, other } = await neighbours();
    const sick = await seedSick(other.id, { asleep: 1 });
    await seedWallFact(SICK, { owner: other, pet: sick, at: NOW - 1 });

    expect(await firstIds(phone)).toEqual([sickIdOf(sick, NOW - 1)]);
  });
});

describe('one that nobody sees (R272, R276)', () => {
  it('E08-REQ-10: resting, whatever was saved; the rest of its entries stay', async () => {
    const { phone, kid, other } = await neighbours();
    const seed = { wellbeing: 'sick', resting: 1, rested_at: NOW } as const;
    const resting = await seedAdult(other.id, { ...EMPTY, ...seed });
    await seedWallFact(SICK, { owner: other, pet: resting, at: NOW - 1 });
    const visit = await seedWallFact('visit.made', { actor: kid, owner: other, pet: resting });

    for (const scope of SCOPES) expect(await everyId(phone, scope)).toEqual([visit.id]);
  });

  it('E08-REQ-10: sent to rest by its owner', async () => {
    const { phone, phoneOf, other } = await neighbours();
    const sick = await seedAdult(other.id, { ...EMPTY, wellbeing: 'sick' });
    await seedWallFact(SICK, { owner: other, pet: sick, at: NOW - 1 });
    expect(await firstIds(phone)).toEqual([sickIdOf(sick, NOW - 1)]);

    // Brisa stays at home, so it may go.
    await success(await sendToRest(await phoneOf('other'), sick.id));

    expect(await firstIds(phone)).toEqual([]);
  });

  it.each(['saved', 'only in memory'])(
    'E08-REQ-10, E08-REQ-13: of a Member who is retired, %s',
    async (how) => {
      const { phoneOf, other, kid, retire } = await neighbours();
      const at = NOW - 5 * MINUTE;
      const sick =
        how === 'saved' ? await seedSick(other.id) : await seedNeglectedPet(other.id, at);
      if (how === 'saved') await seedWallFact(SICK, { owner: other, pet: sick, at });
      const visit = await seedWallFact('visit.made', { actor: kid, owner: other, pet: sick });
      const phone = await phoneOf('kid');
      expect(await firstIds(phone)).toEqual([visit.id, sickIdOf(sick, at)]);

      await retire(other.id);

      for (const scope of SCOPES) expect(await everyId(phone, scope)).toEqual([visit.id]);
      expect(await everyId(await phoneOf('otherTutor'), 'family')).toEqual([visit.id]);
    },
  );
});

describe('its place (R277)', () => {
  it.each(['saved', 'only in memory'])(
    'E08-REQ-10: on the second page, by its instant: %s',
    async (how) => {
      const { phoneOf, other, seedVisits } = await neighbours();
      const phone = await phoneOf('other');
      const seeded = (await seedVisits(25)).map(({ id }) => id);
      const at = NOW - 21.5 * SECOND;
      const sick =
        how === 'saved' ? await seedSick(other.id) : await seedNeglectedPet(other.id, at);
      if (how === 'saved') await seedWallFact(SICK, { owner: other, pet: sick, at });

      for (const scope of SCOPES) {
        const pages = await everyPage(phone, scope);
        expect(pages.map((page) => page.length)).toEqual([20, 6]);
        expect(idsOf(pages.flat())).toEqual([
          ...seeded.slice(0, 22),
          sickIdOf(sick, at),
          ...seeded.slice(22),
        ]);
      }
    },
  );

  it('E08-REQ-10: it takes a place in the first page, and moves another to the second', async () => {
    const { phoneOf, other, seedVisits } = await neighbours();
    const phone = await phoneOf('other');
    const seeded = (await seedVisits(20)).map(({ id }) => id);
    const at = NOW - 18.5 * SECOND;
    const sick = sickIdOf(await seedNeglectedPet(other.id, at), at);

    for (const scope of SCOPES) {
      const first = await wallOf(phone, { scope });
      expect(idsOf(first.entries)).toEqual([...seeded.slice(0, 19), sick]);
      const cursor = await cursorAt(sick);
      expect(first.nextCursor).toBe(cursor);
      const { entries, nextCursor } = await wallOf(phone, { scope, cursor });
      expect([idsOf(entries), nextCursor]).toEqual([[seeded[19]], null]);
    }
  });

  it('E08-REQ-08, E08-REQ-10: with the instant of two others, by its id', async () => {
    const { phoneOf, kid, other, pet } = await neighbours();
    const phone = await phoneOf('other');
    const seed = { actor: kid, owner: other, pet };
    const [high, low] = [
      await seedWallFact('visit.made', { ...seed, id: idFrom('f') }),
      await seedWallFact('visit.made', { ...seed, id: idFrom('0') }),
    ];
    const sick = sickIdOf(await seedNeglectedPet(other.id, NOW), NOW);

    for (const scope of SCOPES) {
      expect(await everyId(phone, scope)).toEqual([high.id, sick, low.id]);
      const leftAfter = async (id: string) =>
        idsOf((await wallOf(phone, { scope, cursor: await cursorAt(id) })).entries);
      expect(await leftAfter(high.id)).toEqual([sick, low.id]);
      expect(await leftAfter(sick)).toEqual([low.id]);
      expect(await leftAfter(low.id)).toEqual([]);
    }
  });

  it('E08-REQ-10: many of them make pages too', async () => {
    const { phone, world } = await neighbours();
    const { other, otherTutor } = world;
    const wanted = [];
    for (let index = 0; index < 23; index += 1) {
      const at = NOW - index * MINUTE;
      const owner = index % 2 ? other : otherTutor;
      wanted.push(sickIdOf(await seedNeglectedPet(owner.id, at), at));
    }

    const pages = await everyPage(phone, 'clan');

    expect(pages.map((page) => page.length)).toEqual([20, 3]);
    expect(idsOf(pages.flat())).toEqual(wanted);
  });
});

describe('older than the 30 days (R269, PINNED)', () => {
  it.each(['saved', 'only in memory'])(
    'E08-REQ-05, E08-REQ-10: on no page, although it is still sick: %s',
    async (how) => {
      const { world, kid, other, mine, pet: brisa } = await neighbours();
      const instant = Date.UTC(2027, 0, 30, 9);
      await update('carogotchis', mine.id, { resting: 1, rested_at: NOW, stage: 'adult' });
      const phone = await phoneAt(instant, kid, world.codeA.id);
      const start = startOfClanDay('2027-01-01');
      const fellAt = async (at: number, name: string) => {
        if (how !== 'saved') return seedNeglectedPet(other.id, at);
        const pet = await seedSick(other.id, { name, last_updated_at: instant });
        await seedWallFact(SICK, { owner: other, pet, at });
        return pet;
      };
      const [oldest] = [await fellAt(start, 'Junco'), await fellAt(start - 1, 'Nube')];
      // The one that `neighbours` gives is well on that day.
      await update('carogotchis', brisa.id, { last_updated_at: instant });

      const { entries, nextCursor } = await wallOf(phone, { scope: 'clan' });

      expect(entries).toStrictEqual([sickEntry(oldest, other, start)]);
      expect(entries[0]?.clanDay).toBe('2027-01-01');
      expect(nextCursor).toBeNull();
      expect(clanDay(start - 1), 'control').toBe('2026-12-31');
    },
  );
});
