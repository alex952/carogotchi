/** «What the answer tells» of CONTRACTS-8.2.md: the facts, the people and the rest (R330 to R333, R337, R338). */
import { type ActivityType, activityPayloadSchemas } from '@caromagotchi/contracts/activity';
import { WHILE_AWAY_COUNTS } from '@caromagotchi/contracts/wall';
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import {
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
  seedUsage,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { dated, ROOMY, sendDate } from '../support/friendship';
import { update } from '../support/inspect';
import { seedStack } from '../support/items';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { clanDay } from '../support/seams';
import {
  clanOf,
  emoted,
  FOODS,
  gifted,
  helped,
  LIMITS,
  miniOf,
  sendEmote,
  sendGift,
  sendHelp,
  TOYS,
  visited,
} from '../support/social';
import { seedMark, seedWallFact, sendSeen, whileAwayOf } from '../support/wall';
import { DAY } from '../support/world';
import { countsOf, lastSeqNow, NOW, namesIn, returning, rowOf } from './while-away-setup';

beforeEach(resetDatabase);

const TOLD = Object.keys(WHILE_AWAY_COUNTS) as (keyof typeof WHILE_AWAY_COUNTS)[];
const NOTHING = { people: [], eggs: [], dates: [], more: false };

describe('which facts (R330)', () => {
  it('E08-REQ-33, E08-REQ-35: the example of the contract', async () => {
    const { phone, iris, noa, gil, brisa, musgo, did, fillTo } = await returning();
    await did(gil, 'visit.made');
    await fillTo(40);
    await seedMark(iris.id, 40);
    const at = async (seq: number, seed: () => Promise<{ seq: number }>) => {
      await fillTo(seq - 1);
      expect((await seed()).seq, 'control').toBe(seq);
    };
    await at(41, () => did(iris, 'care.performed'));
    await at(43, () => did(noa, 'visit.made'));
    await at(44, () => did(noa, 'interaction.help'));
    await at(45, () => seedWallFact('carogotchi.became_sick', { owner: iris, pet: brisa }));
    await at(47, () => did(gil, 'interaction.gift'));
    await at(50, () => did(noa, 'interaction.emote'));
    await fillTo(53);

    const read = await whileAwayOf(phone);

    expect(read).toMatchObject({ upToSeq: 50, more: false, eggs: [], dates: [] });
    expect(read.people).toStrictEqual([
      rowOf(noa, { visit: 1, help: 1, emote: 1 }, { replyTo: musgo }),
      rowOf(gil, { gift: 1 }),
    ]);
    expect(read.carogotchis).toStrictEqual([{ ...miniOf(brisa), gifted: true }]);
  });

  it('E08-REQ-33: those of the real commands', async () => {
    const { phone, phoneOf, iris, noa, gil, brisa, musgo } = await returning();
    for (const { id } of [brisa, musgo]) await update('carogotchis', id, ROOMY);
    const [phoneOfNoa, phoneOfGil] = [await phoneOf('kid'), await phoneOf('tutor')];
    await seedStack(gil.id, TOYS[0] as string, 1);

    await visited(phoneOfNoa, brisa.id);
    await helped(await sendHelp(phoneOfNoa, brisa.id, 'feed'));
    await emoted(await sendEmote(phoneOfNoa, brisa.id));
    const { friendship } = await dated(await sendDate(phoneOfNoa, brisa.id, musgo.id));
    await gifted(await sendGift(phoneOfGil, brisa.id, TOYS[0]));

    const read = await whileAwayOf(phone);
    expect(read.people).toStrictEqual([
      rowOf(gil, { gift: 1 }),
      rowOf(noa, { visit: 1, help: 1, emote: 1, date: 1 }, { replyTo: musgo }),
    ]);
    expect(read.dates).toMatchObject([
      { own: { id: brisa.id }, other: { id: musgo.id }, level: friendship.level },
    ]);
    expect(read.carogotchis).toMatchObject([{ id: brisa.id, gifted: true }]);
    expect(read.upToSeq).toBeGreaterThan(4);

    await success(await sendSeen(phone, iris.id, read.upToSeq));
    expect(await whileAwayOf(phone)).toMatchObject({ ...NOTHING, upToSeq: read.upToSeq });
    // Whoever did it all is told nothing of it.
    expect(await whileAwayOf(phoneOfNoa)).toMatchObject(NOTHING);
  });

  it.each(TOLD)('E08-REQ-33: %s is told, by its own key', async (type) => {
    const { phone, noa, musgo, did } = await returning();
    const other = type === 'interaction.date' ? { other: musgo } : {};
    const { seq } = await did(noa, type, other);
    await did(noa, type, other);

    const read = await whileAwayOf(phone);
    expect(read.people).toStrictEqual([
      rowOf(noa, { [WHILE_AWAY_COUNTS[type]]: 2 }, { replyTo: musgo }),
    ]);
    expect(read.upToSeq).toBe(seq + 1);
  });

  it.each(
    (Object.keys(activityPayloadSchemas) as ActivityType[]).filter(
      (type) => !(type in WHILE_AWAY_COUNTS),
    ),
  )('E08-REQ-33: %s is not, though somebody else made it', async (type) => {
    const { phone, iris, noa, did } = await returning();
    await seedMark(iris.id, (await did(noa, 'visit.made')).seq);
    await did(noa, type);
    await seedWallFact(type, { owner: iris });

    expect(await whileAwayOf(phone)).toMatchObject({ ...NOTHING, upToSeq: 1 });
  });

  it.each(TOLD)(
    'E08-REQ-33: %s: neither with one of one’s own nor with that of others',
    async (type) => {
      const { phone, iris, noa, gil, musgo, did } = await returning();
      await did(iris, type, { other: musgo });
      await seedWallFact(type, { actor: iris, owner: noa, pet: musgo });
      await seedWallFact(type, { actor: gil, owner: noa, pet: musgo });

      expect(await whileAwayOf(phone)).toMatchObject({ ...NOTHING, upToSeq: 0 });
    },
  );

  it('E08-REQ-33: that of their own Family, and of one that rests now, counts all the same', async () => {
    const { phone, iris, world, did } = await returning();
    const resting = await seedResting(iris.id, NOW, { name: 'Junco' });
    await did(world.otherTutor, 'interaction.gift', { pet: resting });

    const read = await whileAwayOf(phone);
    expect(read.people).toStrictEqual([rowOf(world.otherTutor, { gift: 1 })]);
    expect(read.carogotchis).toMatchObject([{ name: 'Brisa', gifted: false }]);
  });

  it('E08-REQ-33: one of long ago, which the Muro no longer has', async () => {
    const { phone, noa, musgo, did } = await returning();
    const at = NOW - 90 * DAY;
    await did(noa, 'visit.made', { at });

    expect((await whileAwayOf(phone)).people).toStrictEqual([
      rowOf(noa, { visit: 1 }, { replyTo: musgo, at }),
    ]);
  });
});

describe('the mark and the 200 (R331, R332)', () => {
  it('E08-REQ-34, E08-REQ-68: each Member from their own mark, and from 0 without one', async () => {
    const { phone, phoneOf, iris, noa, world, did } = await returning();
    const pet = await seedBaby(world.otherTutor.id);
    await did(noa, 'visit.made');
    await did(noa, 'visit.made', { owner: world.otherTutor, pet });
    await did(noa, 'interaction.help');
    await seedMark(iris.id, 1);

    expect((await whileAwayOf(phone)).people).toMatchObject([{ counts: countsOf({ help: 1 }) }]);
    expect(await whileAwayOf(await phoneOf('otherTutor'))).toMatchObject({
      upToSeq: 2,
      people: [{ counts: countsOf({ visit: 1 }) }],
    });
  });

  it('E08-REQ-34: without anything new, `upToSeq` is the mark, whatever has happened to others', async () => {
    const { phone, iris, fillTo, did } = await returning();
    await fillTo(40);
    await seedMark(iris.id, 40);
    await did(iris, 'interaction.gift');
    await fillTo(45);

    expect(await whileAwayOf(phone)).toMatchObject({ ...NOTHING, upToSeq: 40 });
  });

  it('E08-REQ-34: 230: the first 200, and the other 30 the next time', async () => {
    const { phone, iris, noa, gil, brisa, did } = await returning();
    const junco = await seedBaby(iris.id, { name: 'Junco' });
    for (let index = 0; index < 199; index += 1) {
      await did(noa, 'visit.made');
      // Those that are not told do not take a place.
      if (index % 10 === 0) await did(iris, 'care.performed');
    }
    const last = await did(noa, 'interaction.help');
    await did(gil, 'interaction.gift');
    for (let index = 0; index < 29; index += 1) await did(noa, 'interaction.emote');

    const first = await whileAwayOf(phone);
    expect(first).toMatchObject({ upToSeq: last.seq, more: false });
    expect(first.people).toMatchObject([
      { member: { id: noa.id }, counts: countsOf({ visit: 199, help: 1 }) },
    ]);
    expect(first.carogotchis.map(({ gifted }) => gifted)).toEqual([false, false]);

    await success(await sendSeen(phone, iris.id, first.upToSeq));
    const second = await whileAwayOf(phone);
    expect(second.upToSeq).toBe(await lastSeqNow());
    expect(second.people).toMatchObject([
      { member: { id: noa.id }, counts: countsOf({ emote: 29 }) },
      { member: { id: gil.id }, counts: countsOf({ gift: 1 }) },
    ]);
    expect(second.carogotchis).toMatchObject([
      { id: brisa.id, gifted: true },
      { id: junco.id, gifted: false },
    ]);

    await success(await sendSeen(phone, iris.id, second.upToSeq));
    expect(await whileAwayOf(phone)).toMatchObject({ ...NOTHING, upToSeq: second.upToSeq });
  });

  it('E08-REQ-34: exactly 200 are all told at once', async () => {
    const { phone, noa, did } = await returning();
    for (let index = 0; index < 200; index += 1) await did(noa, 'visit.made');

    expect(await whileAwayOf(phone)).toMatchObject({
      upToSeq: 200,
      people: [{ counts: countsOf({ visit: 200 }) }],
    });
  });

  it('E08-REQ-34: it is `seq` that decides, and never the instant', async () => {
    const { phone, iris, noa, gil, did } = await returning();
    const seen = await did(noa, 'visit.made', { at: NOW });
    await seedMark(iris.id, seen.seq);
    await did(gil, 'visit.made', { at: NOW - MINUTE });
    const late = await did(noa, 'interaction.help', { at: NOW - 3 * DAY });

    const read = await whileAwayOf(phone);
    expect(read.upToSeq).toBe(late.seq);
    expect(namesIn(read)).toEqual([noa.display_name, gil.display_name]);
  });
});

describe('`people` (R333)', () => {
  it('E08-REQ-35: by their latest `seq`, whose day it says, also if its instant is earlier', async () => {
    const { phone, noa, gil, musgo, did } = await returning();
    const early = NOW - 2 * DAY;
    await did(noa, 'interaction.emote', { at: NOW });
    await did(gil, 'visit.made', { at: NOW });
    await did(noa, 'interaction.help', { at: early });

    expect((await whileAwayOf(phone)).people).toStrictEqual([
      rowOf(noa, { emote: 1, help: 1 }, { replyTo: musgo, at: early }),
      rowOf(gil, { visit: 1 }),
    ]);
    expect(clanDay(early), 'control').not.toBe(clanDay(NOW));
  });

  it.each([
    [5, false],
    [6, true],
    [8, true],
  ])('E08-REQ-35: of %i people, the last five, and `more` is %s', async (size, more) => {
    const { phone, crowd, did } = await returning();
    const people = await crowd(size);
    for (const one of people) await did(one, 'visit.made');
    // The first one comes again: they are cut once they are in order.
    await did(people[0] as (typeof people)[number], 'interaction.help');

    const read = await whileAwayOf(phone);

    expect(read.more).toBe(more);
    const [again, ...rest] = people.map(({ display_name }) => display_name);
    expect(namesIn(read)).toEqual([again, ...rest.reverse()].slice(0, 5));
    expect(read.people[0]?.counts).toEqual(countsOf({ visit: 1, help: 1 }));
    // Those that are left out have been read too.
    expect(read.upToSeq).toBe(size + 1);
  });

  it('E08-REQ-35: many facts of five people are not more people', async () => {
    const { phone, crowd, did } = await returning();
    for (const one of await crowd(5)) {
      for (const type of ['visit.made', 'interaction.emote'] as const) await did(one, type);
    }
    expect(await whileAwayOf(phone)).toMatchObject({ more: false, people: Array(5).fill({}) });
  });

  it('E08-REQ-35, E08-REQ-37: with the name and the avatar of now, also retired', async () => {
    const { phone, noa, gil, did, retire } = await returning();
    await did(noa, 'visit.made');
    await did(gil, 'visit.made');
    const now = { display_name: 'Nuevo nombre', avatar_id: 'avatar-3' };
    await update('members', gil.id, { ...now, display_name_key: 'nuevo nombre' });
    await retire(noa.id);

    expect((await whileAwayOf(phone)).people).toStrictEqual([
      rowOf({ id: gil.id, ...now }, { visit: 1 }),
      rowOf(noa, { visit: 1 }),
    ]);
  });
});

describe('`carogotchis` (R337)', () => {
  it('E08-REQ-38: those that the Clan sees of theirs, in the order of Casa, as they are now', async () => {
    const { phone, iris, brisa } = await returning();
    const sameInstant = { created_at: NOW - 30 * MINUTE };
    const high = await seedNeglectedPet(iris.id, NOW - 5 * MINUTE);
    await update('carogotchis', high.id, sameInstant);
    const low = await seedCarogotchi(iris.id, {
      ...sameInstant,
      id: '00000000-0000-4000-8000-000000000001',
    });
    await seedResting(iris.id);
    await seedBaby(iris.id, { species_id: 'invented', name: 'Raro' });

    const { carogotchis } = await whileAwayOf(phone);

    expect(carogotchis).toStrictEqual([
      { ...miniOf(low), gifted: false },
      { ...miniOf(high, { wellbeing: 'sick' }), gifted: false },
      { ...miniOf(brisa), gifted: false },
    ]);
    // As `GET /api/clan` has them.
    const ofClan = (await clanOf(phone)).families
      .flatMap(({ members }) => members)
      .find(({ id }) => id === iris.id);
    expect(carogotchis.map(({ gifted: _, ...mini }) => mini)).toStrictEqual(ofClan?.carogotchis);
  });

  it('E08-REQ-38: `gifted` only by a gift among the facts read, also a toy', async () => {
    const { phone, iris, noa, brisa, did } = await returning();
    const [toy, food, before, none] = [
      await seedAdult(iris.id, { created_at: NOW + 1 }),
      await seedAdult(iris.id, { created_at: NOW + 2 }),
      await seedAdult(iris.id, { created_at: NOW + 3 }),
      await seedAdult(iris.id, { created_at: NOW + 4 }),
    ];
    const seen = await did(noa, 'interaction.gift', { pet: before });
    await seedMark(iris.id, seen.seq);
    await did(noa, 'interaction.gift', { pet: toy, payload: { itemId: TOYS[0], applied: false } });
    await did(noa, 'interaction.gift', { pet: food, payload: { itemId: FOODS[0], applied: true } });
    await did(noa, 'interaction.help', { pet: none });
    await did(iris, 'interaction.gift', { pet: none });

    const { carogotchis } = await whileAwayOf(phone);
    expect(carogotchis.map(({ id, gifted }) => [id, gifted])).toEqual([
      [brisa.id, false],
      [toy.id, true],
      [food.id, true],
      [before.id, false],
      [none.id, false],
    ]);
  });

  it('E08-REQ-38: the list may be empty, and what was done is told all the same', async () => {
    const { phoneOf, gil, noa, did } = await returning();
    const resting = await seedResting(gil.id);
    await did(noa, 'interaction.gift', { owner: gil, pet: resting });

    const read = await whileAwayOf(await phoneOf('tutor'));
    expect(read.carogotchis).toEqual([]);
    expect(read.people).toHaveLength(1);
  });
});

describe('the uses and the day (R338)', () => {
  it('E08-REQ-31 (D-E08-12): the Emotes of who returns, today', async () => {
    const { phone, iris, noa, musgo } = await returning();
    await seedUsage(iris.id, 4, NOW - DAY, 'emote');
    await seedUsage(iris.id, 2, NOW, 'help');
    await seedUsage(iris.id, 7, NOW);
    await seedUsage(noa.id, 5, NOW, 'emote');
    const emotes = async () => (await whileAwayOf(phone)).emotes;
    expect(await emotes()).toEqual({ used: 0, max: LIMITS.emote });

    for (let used = 1; used <= LIMITS.emote; used += 1) {
      const { interactions } = await emoted(await sendEmote(phone, musgo.id));
      expect(await emotes()).toEqual({ used, max: LIMITS.emote });
      expect(await emotes()).toEqual(interactions.emote);
    }
  });

  it.each([
    ['2027-01-04T12:00:00Z', '2027-01-04', '2027-01-04T23:00:00Z'],
    ['2027-01-04T22:59:59.999Z', '2027-01-04', '2027-01-04T23:00:00Z'],
    ['2027-01-04T23:00:00Z', '2027-01-05', '2027-01-05T23:00:00Z'],
    ['2027-03-27T23:30:00Z', '2027-03-28', '2027-03-28T22:00:00Z'],
    ['2027-03-28T10:00:00Z', '2027-03-28', '2027-03-28T22:00:00Z'],
    ['2027-10-30T22:30:00Z', '2027-10-31', '2027-10-31T23:00:00Z'],
  ])('E08-REQ-31: at %s it is %s, until %s', async (instant, today, next) => {
    const { clock, phoneOf, iris } = await returning();
    const now = Date.parse(instant);
    clock.advance(now - clock.now());
    await seedUsage(iris.id, 3, now, 'emote');

    expect(await whileAwayOf(await phoneOf('other'))).toMatchObject({
      serverNow: now,
      today,
      nextDayAt: Date.parse(next),
      emotes: { used: 3 },
    });
  });
});
