/** `replyTo`, `dates` and `eggs` of CONTRACTS-8.2.md (R334 to R336). */
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import {
  claimEgg,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedResting,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { dated, friendshipEggsOf, ROOMY, seedFriendship, sendDate } from '../support/friendship';
import { update } from '../support/inspect';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { clanDay } from '../support/seams';
import { miniOf } from '../support/social';
import { seedFriendshipEgg, seedMark, sendSeen, whileAwayOf } from '../support/wall';
import { DAY } from '../support/world';
import { countsOf, NOW, returning, rowOf } from './while-away-setup';

beforeEach(resetDatabase);

type Context = Awaited<ReturnType<typeof returning>>;

/** Musgo is the oldest of Noa's; Nube came later. */
async function withNube() {
  const context = await returning();
  const nube = await seedAdult(context.noa.id, { name: 'Nube', created_at: NOW });
  const replyTo = async () => (await whileAwayOf(context.phone)).people[0]?.replyTo;
  return { ...context, nube, replyTo };
}

describe('`replyTo` (R334)', () => {
  it('E08-REQ-36: whoever went on the date, though they have an older one', async () => {
    const { dateOf, did, noa, nube, replyTo } = await withNube();
    await dateOf(1, { other: nube });
    await did(noa, 'interaction.help');
    expect(await replyTo()).toBe(nube.id);
  });

  it('E08-REQ-36: of two dates, the latest by its `seq`', async () => {
    const { dateOf, nube, musgo, replyTo } = await withNube();
    await dateOf(1, { at: NOW });
    await dateOf(1, { other: nube, at: NOW - MINUTE });
    expect(await replyTo()).toBe(nube.id);
    await dateOf(1, { at: NOW - 2 * MINUTE });
    expect(await replyTo()).toBe(musgo.id);
  });

  it('E08-REQ-36: if that one rests now, the first at home, and not that of an earlier date', async () => {
    const { dateOf, noa, nube, musgo, phoneOf, replyTo } = await withNube();
    const junco = await seedAdult(noa.id, { name: 'Junco', created_at: NOW + 1 });
    await dateOf(1, { other: junco });
    await dateOf(1, { other: nube });
    expect(await replyTo(), 'control').toBe(nube.id);
    await success(await sendToRest(await phoneOf('kid'), nube.id));
    expect(await replyTo()).toBe(musgo.id);
  });

  it('E08-REQ-36: whoever only helped, their first at home', async () => {
    const { did, noa, musgo, replyTo } = await withNube();
    await seedResting(noa.id, NOW, { created_at: NOW - DAY });
    await did(noa, 'interaction.help');
    expect(await replyTo()).toBe(musgo.id);
  });

  it('E08-REQ-36: a date that has been seen no longer counts', async () => {
    const { dateOf, did, noa, iris, nube, musgo, replyTo } = await withNube();
    await seedMark(iris.id, (await dateOf(1, { other: nube })).seq);
    await did(noa, 'visit.made');
    expect(await replyTo()).toBe(musgo.id);
  });

  it('E08-REQ-36: of two that came at once, by their id, and an egg included', async () => {
    const { phone, gil, did } = await returning();
    const [low, high] = ['1', '2'].map((digit) => `0000000${digit}-0000-4000-8000-000000000000`);
    await seedBaby(gil.id, { id: high });
    await did(gil, 'visit.made');
    const replyTo = async () => (await whileAwayOf(phone)).people[0]?.replyTo;
    expect(await replyTo()).toBe(high);
    await seedCarogotchi(gil.id, { id: low });
    expect(await replyTo()).toBe(low);
  });

  it('E08-REQ-36: whoever only has an egg, the egg', async () => {
    const { phone, gil, did } = await returning();
    const egg = await seedCarogotchi(gil.id);
    await did(gil, 'visit.made');
    expect((await whileAwayOf(phone)).people).toStrictEqual([
      rowOf(gil, { visit: 1 }, { replyTo: egg }),
    ]);
  });

  it.each<[string, (context: Context) => Promise<unknown>]>([
    ['is retired', ({ retire, noa }) => retire(noa.id)],
    [
      'has only one that rests',
      ({ musgo }) => update('carogotchis', musgo.id, { resting: 1, rested_at: NOW }),
    ],
    [
      'has only one of a Species that is not known',
      ({ musgo }) => update('carogotchis', musgo.id, { species_id: 'invented' }),
    ],
  ])('E08-REQ-36, E08-REQ-37: null for whoever %s, and the row stays', async (_, happens) => {
    const context = await returning();
    const { phone, noa, did, dateOf } = context;
    await dateOf(1);
    await did(noa, 'visit.made');
    await happens(context);

    const read = await whileAwayOf(phone);
    expect(read.people).toStrictEqual([rowOf(noa, { visit: 1, date: 1 })]);
    expect(read.dates).toEqual([]);
  });

  it('E08-REQ-36: each person their own', async () => {
    const { phone, gil, noa, did, dateOf, musgo } = await returning();
    const junco = await seedBaby(gil.id);
    await dateOf(1);
    await did(gil, 'visit.made');
    expect(
      (await whileAwayOf(phone)).people.map(({ member, replyTo }) => [member.id, replyTo]),
    ).toEqual([
      [gil.id, junco.id],
      [noa.id, musgo.id],
    ]);
  });
});

describe('`dates` (R335)', () => {
  it('E08-REQ-38: both as they are now, with the hearts and the day of the fact', async () => {
    const { phone, iris, noa, musgo, brisa, dateOf } = await returning();
    const at = NOW - 2 * DAY;
    await dateOf(2, { at });
    await seedFriendship(musgo, brisa, 16);
    await update('carogotchis', musgo.id, { name: 'Trébol', version: 7 });
    const sick = await seedNeglectedPet(iris.id, NOW - 5 * MINUTE);
    await dateOf(0, { pet: sick });

    const read = await whileAwayOf(phone);
    const other = miniOf(musgo, { name: 'Trébol', version: 7 });
    expect(read.dates).toStrictEqual([
      { own: miniOf(brisa), other, level: 2, clanDay: clanDay(at) },
      { own: miniOf(sick, { wellbeing: 'sick' }), other, level: 0, clanDay: clanDay(NOW) },
    ]);
    expect(read.people).toMatchObject([{ member: { id: noa.id }, counts: { date: 2 } }]);
  });

  it.each([5, 6, 7])('E08-REQ-38: of %i, the last five, in order of `seq`', async (size) => {
    const { phone, dateOf } = await returning();
    // Their instants go backwards, and they are all of the same pair.
    for (let index = 0; index < size; index += 1) {
      await dateOf(index % 6, { at: NOW - index * DAY });
    }

    const read = await whileAwayOf(phone);
    const all = Array.from({ length: size }, (_, index) => [index % 6, clanDay(NOW - index * DAY)]);
    expect(read.dates.map(({ level, clanDay: day }) => [level, day])).toEqual(all.slice(-5));
    expect(read.people[0]?.counts).toEqual(countsOf({ date: size }));
    expect(read.more).toBe(false);
  });

  it('E08-REQ-38: what cannot be shown is left out before the cut, and counted', async () => {
    const { phone, iris, noa, dateOf } = await returning();
    const resting = {
      own: await seedResting(iris.id),
      other: await seedResting(noa.id),
    };
    for (const level of [0, 1, 2, 3, 4]) await dateOf(level);
    await dateOf(5, { pet: resting.own });
    await dateOf(5, { other: resting.other });
    const unreadable = [{}, { points: 9 }, { points: 9, level: 6 }, { level: '2' }, null, 'dos'];
    for (const payload of unreadable) await dateOf(5, { payload });

    const read = await whileAwayOf(phone);
    expect(read.dates.map(({ level }) => level)).toEqual([0, 1, 2, 3, 4]);
    expect(read.people[0]?.counts).toEqual(countsOf({ date: 7 + unreadable.length }));
  });
});

/** The date of Musgo with Brisa and the egg that it gave to Iris, both of `at`. */
async function dateWithEgg(
  { iris, noa, brisa, musgo, dateOf }: Context,
  at = NOW,
  seed: Partial<Parameters<typeof seedFriendshipEgg>[0]> = {},
) {
  const date = await dateOf(1, { at });
  const egg = await seedFriendshipEgg({
    owner: iris,
    friend: noa,
    own: brisa,
    other: musgo,
    at,
    ...seed,
  });
  return { date, ...egg };
}

const eggsIn = async ({ phone }: Pick<Context, 'phone'>) => (await whileAwayOf(phone)).eggs;

describe('`eggs` (R336)', () => {
  it('E08-REQ-33, E08-REQ-38: a real date: whoever was visited is told, and whoever had it is not', async () => {
    const context = await returning();
    const { phone, phoneOf, iris, brisa, musgo } = context;
    for (const { id } of [brisa, musgo]) await update('carogotchis', id, ROOMY);
    await seedFriendship(musgo, brisa, 19);
    await dated(await sendDate(await phoneOf('kid'), brisa.id, musgo.id));
    const [grant] = await friendshipEggsOf(iris.id);

    const read = await whileAwayOf(phone);
    expect(read.eggs).toMatchObject([
      {
        grantId: grant?.id,
        speciesId: grant?.content_id,
        own: { id: brisa.id, name: 'Brisa' },
        other: { id: musgo.id, name: 'Musgo' },
      },
    ]);
    expect(read.dates).toMatchObject([{ own: read.eggs[0]?.own, other: read.eggs[0]?.other }]);
    expect(read.people).toMatchObject([{ counts: countsOf({ date: 1 }) }]);

    expect(await friendshipEggsOf(context.noa.id), 'control').toHaveLength(1);
    expect(await whileAwayOf(await phoneOf('kid'))).toMatchObject({ eggs: [], people: [] });

    expect((await claimEgg(phone, String(grant?.id))).status).toBe(201);
    const after = await whileAwayOf(phone);
    expect(after).toMatchObject({ eggs: [], upToSeq: read.upToSeq, dates: [{}] });
  });

  it('E08-REQ-38: whole, with the Species of its grant and in order of `seq`', async () => {
    const context = await returning();
    const { brisa, musgo } = context;
    const second = await dateWithEgg(context, NOW, { milestone: 2 });
    const first = await dateWithEgg(context, NOW - DAY);
    await update('grants', first.grant.id, { content_id: 'invented' });
    const pair = { own: miniOf(brisa), other: miniOf(musgo) };

    expect(await eggsIn(context)).toStrictEqual([
      { grantId: second.grant.id, speciesId: second.grant.content_id, ...pair },
      { grantId: first.grant.id, speciesId: 'invented', ...pair },
    ]);
  });

  it('E08-REQ-33: one that is at home is not told of, whatever the friend did with theirs', async () => {
    const context = await returning();
    const { iris, noa, brisa, musgo } = context;
    const friendshipId = crypto.randomUUID();
    await dateWithEgg(context, NOW, { friendshipId, isAtHome: true });
    // That of Noa, and others of Iris, still wait.
    await seedFriendshipEgg({ owner: noa, friend: iris, own: musgo, other: brisa, friendshipId });
    await seedPendingEgg(iris.id);
    await seedPendingEgg(iris.id, {
      reason: 'friendship',
      grant_key: `friendship:${friendshipId}:2:${iris.id}`,
    });

    expect(await eggsIn(context)).toEqual([]);
  });

  it.each<[string, (context: Context) => Promise<unknown>]>([
    ['there is no date', async () => {}],
    ['its date is of another instant', ({ dateOf }) => dateOf(1, { at: NOW - 1 })],
    [
      'the date of that instant is of another of the friend',
      async ({ dateOf, noa }) => dateOf(1, { other: await seedAdult(noa.id) }),
    ],
    [
      'the date of that instant is with another of theirs',
      async ({ dateOf, iris }) => dateOf(1, { pet: await seedAdult(iris.id) }),
    ],
    [
      'they had the date themselves',
      ({ did, iris, noa, brisa, musgo }) =>
        did(iris, 'interaction.date', { owner: noa, pet: musgo, other: brisa }),
    ],
    [
      'what is of that instant is a visit',
      ({ did, noa, musgo }) => did(noa, 'visit.made', { other: musgo }),
    ],
  ])('E08-REQ-33 (D-E08-21): not if %s', async (_, happens) => {
    const context = await returning();
    const { iris, noa, brisa, musgo } = context;
    await happens(context);
    await seedFriendshipEgg({ owner: iris, friend: noa, own: brisa, other: musgo });

    expect((await whileAwayOf(context.phone)).eggs).toEqual([]);
  });

  it("E08-REQ-34 (R377): the eggs of 200 dates of one's own keep nothing from being told", async () => {
    const context = await returning();
    const { phone, iris, noa, brisa, musgo, did } = context;
    for (let index = 0; index < 200; index += 1) {
      const at = NOW - (200 - index) * MINUTE;
      // Iris had the date, so Noa was visited, and Iris saw her own egg then.
      await did(iris, 'interaction.date', { owner: noa, pet: musgo, other: brisa, at });
      await did(noa, 'egg.granted', { pet: undefined, origin: 'friendship', at });
    }
    const help = await did(noa, 'interaction.help');

    const read = await whileAwayOf(phone);

    expect(read.people).toMatchObject([{ member: { id: noa.id }, counts: countsOf({ help: 1 }) }]);
    expect(read.upToSeq).toBe(help.seq);
    await success(await sendSeen(phone, iris.id, read.upToSeq));
    expect(await whileAwayOf(phone)).toMatchObject({ people: [], eggs: [], upToSeq: help.seq });
  });

  it('E08-REQ-42 (R377): without news nothing has been read, so nothing is left behind', async () => {
    const context = await returning();
    const { phone, noa, did } = context;
    // Neither an egg without its date nor one whose date was seen can be told.
    await did(noa, 'egg.granted', { pet: undefined, origin: 'friendship' });
    expect(await whileAwayOf(phone)).toMatchObject({ people: [], eggs: [], upToSeq: 0 });
  });

  it('E08-REQ-35: the friend gets no row for an egg', async () => {
    const context = await returning();
    const { iris, noa, brisa, musgo } = context;
    await seedFriendshipEgg({ owner: iris, friend: noa, own: brisa, other: musgo });
    expect((await whileAwayOf(context.phone)).people).toEqual([]);

    await dateWithEgg(context);
    expect((await whileAwayOf(context.phone)).people).toStrictEqual([
      rowOf(noa, { date: 1 }, { replyTo: musgo }),
    ]);
  });

  it('E08-REQ-38: null for one that the Clan does not see, and the egg is told all the same', async () => {
    const context = await returning();
    const { brisa, musgo } = context;
    const { grant } = await dateWithEgg(context);
    const egg = { grantId: grant.id, speciesId: grant.content_id };

    await update('carogotchis', musgo.id, { resting: 1, rested_at: NOW });
    expect(await eggsIn(context)).toStrictEqual([{ ...egg, own: miniOf(brisa), other: null }]);
    expect((await whileAwayOf(context.phone)).dates).toEqual([]);
    await update('carogotchis', brisa.id, { resting: 1, rested_at: NOW });
    expect(await eggsIn(context)).toStrictEqual([{ ...egg, own: null, other: null }]);
    await update('carogotchis', brisa.id, { resting: 0, rested_at: null });
    await update('carogotchis', musgo.id, { resting: 0, rested_at: null });
    await context.retire(context.noa.id);
    expect(await eggsIn(context)).toStrictEqual([{ ...egg, own: miniOf(brisa), other: null }]);
  });

  it('E08-REQ-38: the date of an egg may be one that cannot be drawn', async () => {
    const context = await returning();
    const { iris, noa, brisa, musgo, dateOf } = context;
    await dateOf(1, { payload: {} });
    const { grant } = await seedFriendshipEgg({
      owner: iris,
      friend: noa,
      own: brisa,
      other: musgo,
    });

    expect(await whileAwayOf(context.phone)).toMatchObject({
      dates: [],
      eggs: [{ grantId: grant.id }],
    });
  });

  it('E08-REQ-38: one whose payload cannot be read is left out, and nothing else', async () => {
    const context = await returning();
    const { iris, noa, brisa, musgo, did } = context;
    const { grant } = await dateWithEgg(context);
    const friendshipId = crypto.randomUUID();
    await seedPendingEgg(iris.id, { grant_key: `friendship:${friendshipId}:1:${iris.id}` });
    const whole = {
      friendshipId,
      milestone: 1,
      ownCarogotchiId: brisa.id,
      otherCarogotchiId: musgo.id,
    };
    for (const payload of [
      null,
      {},
      'uno',
      { ...whole, friendshipId: undefined },
      { ...whole, milestone: 0 },
      { ...whole, milestone: '1' },
      { ...whole, ownCarogotchiId: undefined },
      { ...whole, otherCarogotchiId: 'musgo' },
    ]) {
      await did(noa, 'egg.granted', { pet: undefined, origin: 'friendship', payload });
    }

    expect(await eggsIn(context)).toMatchObject([{ grantId: grant.id }]);
  });

  it('E08-REQ-38 (R368): one whose date cannot be read is told all the same: the date is counted and not shown', async () => {
    const context = await returning();
    const { iris, noa, brisa, musgo, dateOf, phone } = context;
    await dateOf(1, { at: NOW, payload: { points: 'veinte' } });
    const { grant } = await seedFriendshipEgg({
      owner: iris,
      friend: noa,
      own: brisa,
      other: musgo,
      at: NOW,
    });

    const { eggs, dates, people } = await whileAwayOf(phone);

    expect(eggs).toMatchObject([
      { grantId: grant.id, own: { id: brisa.id }, other: { id: musgo.id } },
    ]);
    expect(dates).toEqual([]);
    expect(people.map(({ counts }) => counts)).toEqual([countsOf({ date: 1 })]);
  });

  it('E08-REQ-34 (D-E08-35): one that the cut of 200 parts from its date is never told of', async () => {
    const context = await returning();
    const { phone, iris, noa, did } = context;
    for (let index = 0; index < 199; index += 1) await did(noa, 'visit.made');
    const { date, fact } = await dateWithEgg(context);
    expect([date.seq, fact.seq], 'control').toEqual([200, 201]);

    const first = await whileAwayOf(phone);
    expect(first).toMatchObject({ upToSeq: 200, eggs: [], dates: [{}] });
    await success(await sendSeen(phone, iris.id, 200));

    expect(await whileAwayOf(phone)).toMatchObject({ upToSeq: 200, eggs: [], people: [] });
    expect(await friendshipEggsOf(iris.id), 'it waits').toMatchObject([{ status: 'pending' }]);
  });

  it('E08-REQ-34: both within the 200 are told together', async () => {
    const context = await returning();
    const { noa, did } = context;
    for (let index = 0; index < 198; index += 1) await did(noa, 'visit.made');
    const { fact } = await dateWithEgg(context);

    expect(fact.seq, 'control').toBe(200);
    expect(await eggsIn(context)).toHaveLength(1);
  });
});
