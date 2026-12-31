/** «Which ones, and in what order» of CONTRACTS-8.1.md (R269 to R271): the 30 days, the order, the pages. */
import type { WallScope } from '@caromagotchi/contracts/wall';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Browser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { phoneAt, seedNeglectedPet } from '../support/metrics';
import { startOfClanDay } from '../support/seams';
import { told } from '../support/social';
import { everyPage, seedDateWithEggs, seedWallFact, WALL, wallOf } from '../support/wall';
import { AN_UNKNOWN_ID, DAY } from '../support/world';
import {
  everyId,
  firstIds,
  idFrom,
  idsOf,
  inOrder,
  NOW,
  neighbours,
  SCOPES,
  SECOND,
  SICK,
  sickIdOf,
} from './setup';

beforeEach(resetDatabase);

const INVALID = { status: 422, code: 'validation_failed', details: { fields: ['cursor'] } };

const pageAfter = async (phone: Browser, cursor: string, scope: WallScope = 'clan') => {
  const { entries, nextCursor } = await wallOf(phone, { scope, cursor });
  return { ids: idsOf(entries), nextCursor };
};

describe('the pages (R270, R271)', () => {
  it.each([
    [0, [0]],
    [1, [1]],
    [19, [19]],
    [20, [20]],
    [21, [20, 1]],
    [40, [20, 20]],
    [41, [20, 20, 1]],
  ])('E08-REQ-07, E08-REQ-08: %i entries make %j', async (count, sizes) => {
    const { phone, seedVisits } = await neighbours();
    const seeded = await seedVisits(count);

    for (const scope of SCOPES) {
      const pages = await everyPage(phone, scope);
      expect(pages.map((page) => page.length)).toEqual(sizes);
      expect(idsOf(pages.flat())).toEqual(seeded.map(({ id }) => id));
      const first = await wallOf(phone, { scope });
      expect(first.nextCursor).toBe(count > 20 ? seeded[19]?.id : null);
    }
  });

  it('E08-REQ-07, E08-REQ-08: 41, two of them with the same instant at each cut, each once', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const facts = [];
    for (let index = 0; index < 41; index += 1) {
      // The 20th and the 21st happened at once, and so did the 40th and the 41st.
      const at = NOW - (index === 20 || index === 40 ? index - 1 : index) * SECOND;
      const start = index === 19 || index === 39 ? 'f' : index === 20 || index === 40 ? '0' : '7';
      const id = idFrom(start);
      facts.push(await seedWallFact('visit.made', { actor: kid, owner: other, pet, at, id }));
    }

    for (const scope of SCOPES) {
      const pages = await everyPage(phone, scope);
      expect(pages.map((page) => page.length)).toEqual([20, 20, 1]);
      expect(idsOf(pages.flat())).toEqual(facts.map(({ id }) => id));
    }
  });

  it('E08-REQ-07: `seq` never decides: neither which goes first nor where a page is cut', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const facts = [];
    // Saved in an order that has nothing to do with that of their instants, some of them equal.
    for (let index = 0; index < 45; index += 1) {
      const at = NOW - ((index * 17) % 15) * SECOND;
      facts.push(await seedWallFact('visit.made', { actor: kid, owner: other, pet, at }));
    }

    for (const scope of SCOPES) expect(await everyId(phone, scope)).toEqual(inOrder(facts));
  });

  it('E08-REQ-07: at the same instant by id, character by character and not by language', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const sick = await seedNeglectedPet(other.id, NOW);
    const seed = { actor: kid, owner: other, pet };
    // A capital goes before every small letter, and by language it would not.
    for (const id of [
      idFrom('a'),
      idFrom('B'),
      idFrom('CC'),
      idFrom('D'),
      idFrom('cb'),
      idFrom('d'),
      idFrom('0'),
      idFrom('9'),
    ]) {
      await seedWallFact('visit.made', { ...seed, id });
    }
    const starts = async (scope: WallScope) =>
      (await firstIds(phone, scope)).map((id) => id.replace(/[0-]*-0000-4000.*$/, ''));

    const wanted = ['d', 'cb', 'a', 'D', 'CC', 'B', '9', ''];
    expect(await starts('family')).toEqual(wanted);
    // That of a sickness begins with «ca», and is one more among them.
    expect(await starts('clan')).toEqual(['d', 'cb', sickIdOf(sick, NOW), ...wanted.slice(2)]);
  });

  it('E08-REQ-07: both halves of a Family are one list', async () => {
    const { phone, world, kid, other, mine, pet } = await neighbours();
    const facts = [];
    for (let index = 0; index < 43; index += 1) {
      const at = NOW - Math.floor(index / 3) * SECOND;
      // By somebody of the Family, to somebody of the Family and both.
      const [seed] = [
        { actor: kid, owner: other, pet },
        { actor: other, owner: kid, pet: mine },
        { actor: world.tutor, owner: kid, pet: mine },
      ].slice(index % 3);
      facts.push(await seedWallFact('visit.made', { ...seed, at }));
    }

    const pages = await everyPage(phone, 'family');

    expect(pages.map((page) => page.length)).toEqual([20, 20, 3]);
    expect(idsOf(pages.flat())).toEqual(inOrder(facts));
    expect(await everyId(phone, 'clan')).toEqual(inOrder(facts));
  });

  it('E08-REQ-08: from any entry, what comes is what was left after it', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const facts = [];
    for (let index = 0; index < 25; index += 1) {
      const at = NOW - Math.floor(index / 4) * SECOND;
      facts.push(await seedWallFact('visit.made', { actor: kid, owner: other, pet, at }));
    }
    const all = inOrder(facts);

    for (const scope of SCOPES) {
      for (const [index, cursor] of all.entries()) {
        const left = all.slice(index + 1);
        expect(await pageAfter(phone, cursor, scope)).toEqual({
          ids: left.slice(0, 20),
          nextCursor: left.length > 20 ? left[19] : null,
        });
      }
    }
  });

  it('E08-REQ-07: reading twice gives the same', async () => {
    const { phone, seedVisits } = await neighbours();
    await seedVisits(23);
    for (const scope of SCOPES) {
      expect(await everyPage(phone, scope)).toEqual(await everyPage(phone, scope));
    }
  });
});

describe('the three entries of a date (R270, D-E08-20)', () => {
  it('E08-REQ-07: are always in the same order, in both segments and across two pages', async () => {
    const { phone, phoneOf, kid, other, mine, pet, seedVisits } = await neighbours();
    // 19 newer ones, so that the page is cut among the three; then 18, and none.
    const dates = [];
    for (const place of [0, 1, 2, 3, 4, 5]) {
      const at = NOW - place * DAY;
      dates.push(
        ...(await seedDateWithEggs({ actor: kid, owner: other, own: mine, visited: pet, at })),
      );
    }
    const ordered = inOrder(dates);
    expect(await everyId(phone, 'clan')).toEqual(ordered);

    // Neither of the two Families has the egg of the other one.
    for (const [reader, owner] of [
      [phone, kid],
      [await phoneOf('other'), other],
    ] as const) {
      const { entries } = await wallOf(reader, { scope: 'family' });
      const own = entries.filter(({ type }) => type === 'egg.granted');
      expect(own.map((entry) => entry.owner?.id)).toEqual(Array(6).fill(owner.id));
      expect(idsOf(entries)).toEqual(ordered.filter((id) => idsOf(entries).includes(id)));
      expect(entries).toHaveLength(12);
    }

    for (const newer of [1, 1, 1]) {
      await seedVisits(newer, NOW + SECOND);
      expect((await everyId(phone, 'clan')).filter((id) => ordered.includes(id))).toEqual(ordered);
    }
  });
});

describe('30 Clan days (R269, D-E08-17)', () => {
  it.each([
    ['in winter', NOW, '2025-12-17'],
    ['that of the contract', Date.UTC(2027, 0, 30, 9), '2027-01-01'],
    ['a minute after midnight in Madrid', Date.UTC(2027, 0, 29, 23, 1), '2027-01-01'],
    ['the last minute of a day in Madrid', Date.UTC(2027, 0, 30, 22, 59), '2027-01-01'],
    ['over the change of the clocks in spring', Date.UTC(2026, 3, 10, 8), '2026-03-12'],
    ['over the change of the clocks in autumn', Date.UTC(2026, 10, 10, 8), '2026-10-12'],
  ])('E08-REQ-05: %s', async (_, instant, oldest) => {
    const { world, kid, other, mine, pet } = await neighbours();
    const phone = await phoneAt(instant, kid, world.codeA.id);
    const start = startOfClanDay(oldest);
    const sides = [
      { actor: kid, owner: other, pet },
      { actor: other, owner: kid, pet: mine },
    ];
    const inside = [];
    for (const seed of sides) {
      inside.push(await seedWallFact('visit.made', { ...seed, at: start }));
      await seedWallFact('visit.made', { ...seed, at: start - 1 });
      await seedWallFact('visit.made', { ...seed, at: start - 20 * DAY });
    }
    expect(inside[0]?.clanDay, 'control').toBe(oldest);

    for (const scope of SCOPES) {
      const read = await wallOf(phone, { scope });
      expect(idsOf(read.entries), scope).toEqual(inOrder(inside));
      expect(read.entries.map(({ clanDay }) => clanDay)).toEqual([oldest, oldest]);
      expect(read.nextCursor).toBeNull();
    }
  });

  it('E08-REQ-08: with only older ones left, `nextCursor` is null', async () => {
    const { phone, seedVisits } = await neighbours();
    const start = startOfClanDay('2025-12-17');
    await seedVisits(3, start - 1);
    const seeded = await seedVisits(20, start + 19 * SECOND);

    for (const scope of SCOPES) {
      const read = await wallOf(phone, { scope });
      expect(idsOf(read.entries)).toEqual(seeded.map(({ id }) => id));
      expect(read.nextCursor).toBeNull();
      // Nor does the last one lead to them.
      const last = seeded.at(-1)?.id as string;
      expect(await pageAfter(phone, last, scope)).toEqual({ ids: [], nextCursor: null });
    }
  });

  it('E08-REQ-05: nor is an older one on a page that is not the first', async () => {
    const { phone, seedVisits } = await neighbours();
    const start = startOfClanDay('2025-12-17');
    await seedVisits(3, start - 1);
    const seeded = await seedVisits(25, start + 24 * SECOND);

    for (const scope of SCOPES) {
      expect((await everyPage(phone, scope)).map((page) => page.length)).toEqual([20, 5]);
      expect(await everyId(phone, scope)).toEqual(seeded.map(({ id }) => id));
    }
  });
});

describe('what a cursor may be (R271)', () => {
  it('E08-REQ-08: that of a sickness is a place, whatever is there', async () => {
    const { phone, pet, seedVisits } = await neighbours();
    const seeded = (await seedVisits(5)).map(({ id }) => id);
    // The third one happened 2 s before `NOW`.
    const at = NOW - 2 * SECOND;

    for (const scope of SCOPES) {
      for (const owner of [pet, { id: AN_UNKNOWN_ID }]) {
        const before = await pageAfter(phone, sickIdOf(owner, at + 1), scope);
        expect(before).toEqual({ ids: seeded.slice(2), nextCursor: null });
        const after = await pageAfter(phone, sickIdOf(owner, at - 1), scope);
        expect(after).toEqual({ ids: seeded.slice(3), nextCursor: null });
      }
      expect((await pageAfter(phone, sickIdOf(pet, 0), scope)).ids).toEqual([]);
      const last = sickIdOf(pet, Number.MAX_SAFE_INTEGER);
      expect((await pageAfter(phone, last, scope)).ids).toEqual(seeded);
    }
  });

  it('E08-REQ-08: at its same instant, its id decides', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const seed = { actor: kid, owner: other, pet };
    const [high, low] = [
      await seedWallFact('visit.made', { ...seed, id: idFrom('f') }),
      await seedWallFact('visit.made', { ...seed, id: idFrom('0') }),
    ];

    for (const scope of SCOPES) {
      expect(await firstIds(phone, scope)).toEqual([high.id, low.id]);
      expect((await pageAfter(phone, sickIdOf(pet, NOW), scope)).ids).toEqual([low.id]);
    }
  });

  it('E08-REQ-08: that of any stored fact is its place, also if it is not of the Muro', async () => {
    const { phone, world, other, pet, seedVisits } = await neighbours();
    const { otherTutor } = world;
    const seeded = (await seedVisits(5)).map(({ id }) => id);
    const at = NOW - 2 * SECOND - 1;
    const places = [
      await seedWallFact('care.performed', { actor: other, pet, at }),
      await seedWallFact('carogotchi.became_sad', { owner: other, pet, at }),
      // Of the other Family only.
      await seedWallFact('item.granted', { actor: otherTutor, at }),
      await seedWallFact('carogotchi.recovered', { actor: otherTutor, owner: other, pet, at }),
    ];

    for (const { id, type } of places) {
      for (const scope of SCOPES) {
        const found = await pageAfter(phone, id, scope);
        expect(found, type).toEqual({ ids: seeded.slice(3), nextCursor: null });
      }
    }
  });

  it('E08-REQ-08: also that of an entry of the other segment', async () => {
    const { phone, other, pet, seedVisits } = await neighbours();
    const seeded = (await seedVisits(5)).map(({ id }) => id);
    const at = NOW - 2 * SECOND - 1;
    const theirs = await seedWallFact('carogotchi.evolved', { actor: other, pet, at });

    expect((await pageAfter(phone, theirs.id, 'family')).ids).toEqual(seeded.slice(3));
  });

  it('E08-REQ-08: one older than the 30 days leaves nothing after it', async () => {
    const { phone, seedVisits } = await neighbours();
    await seedVisits(2);
    const [old] = await seedVisits(3, NOW - 40 * DAY);

    for (const scope of SCOPES) {
      expect(await pageAfter(phone, old?.id as string, scope)).toEqual({
        ids: [],
        nextCursor: null,
      });
    }
  });

  it.each([
    ['a word', 'abc'],
    ['a UUID that there is not', AN_UNKNOWN_ID],
    ['more than a whole number can be', `${SICK}:${AN_UNKNOWN_ID}:99999999999999999999`],
    ['the first one that is not safe', `${SICK}:${AN_UNKNOWN_ID}:9007199254740992`],
    ['before 1970', `${SICK}:${AN_UNKNOWN_ID}:-1`],
    ['a part of a millisecond', `${SICK}:${AN_UNKNOWN_ID}:1.5`],
    ['no instant', `${SICK}:${AN_UNKNOWN_ID}:`],
    ['no instant and no colon', `${SICK}:${AN_UNKNOWN_ID}`],
    ['a word for the instant', `${SICK}:${AN_UNKNOWN_ID}:now`],
    ['something after the instant', `${SICK}:${AN_UNKNOWN_ID}:1799064000000:1`],
    ['no UUID', `${SICK}:nope:1799064000000`],
    ['something before', `x${SICK}:${AN_UNKNOWN_ID}:1799064000000`],
    ['another change', `carogotchi.became_sad:${AN_UNKNOWN_ID}:1799064000000`],
    ['some SQL', "' OR 1=1 --"],
  ])('E08-REQ-09: not %s', async (_, cursor) => {
    const { phone, seedVisits } = await neighbours();
    await seedVisits(3);

    for (const scope of SCOPES) {
      const query = new URLSearchParams({ scope, cursor });
      expect(await told(await phone.get(`${WALL}?${query}`))).toEqual(INVALID);
    }
  });
});

describe('a fact that is saved late (R271)', () => {
  it.each(SCOPES)(
    'E08-REQ-08: %s: on the next page or on the first, by its instant',
    async (scope) => {
      const { phone, kid, other, pet, seedVisits } = await neighbours();
      const seeded = (await seedVisits(23)).map(({ id }) => id);
      const first = await wallOf(phone, { scope });
      expect(idsOf(first.entries)).toEqual(seeded.slice(0, 20));
      const cursor = first.nextCursor as string;

      const seed = { actor: kid, owner: other, pet };
      const before = await seedWallFact('visit.made', { ...seed, at: NOW - 20.5 * SECOND });
      const after = await seedWallFact('visit.made', { ...seed, at: NOW - 3.5 * SECOND });

      expect(await pageAfter(phone, cursor, scope)).toEqual({
        ids: [seeded[20], before.id, seeded[21], seeded[22]],
        nextCursor: null,
      });
      expect((await firstIds(phone, scope)).slice(3, 6)).toEqual([seeded[3], after.id, seeded[4]]);
    },
  );
});
