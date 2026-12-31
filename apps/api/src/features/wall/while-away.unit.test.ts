import { type ActivityType, activityPayloadSchemas } from '@caromagotchi/contracts/activity';
import type { Mini } from '@caromagotchi/contracts/clan-view';
import { WHILE_AWAY_FACTS, WHILE_AWAY_ROWS } from '@caromagotchi/contracts/wall';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import { success } from '../../../test/support/adoption';
import { type Browser, newBrowser } from '../../../test/support/browser';
import { expectOnlyRead, watched } from '../../../test/support/carodex';
import {
  claimEgg,
  EMPTY,
  FULL,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedPendingEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { captureConsole } from '../../../test/support/console';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { dated, seedFriendship, sendDate } from '../../../test/support/friendship';
import { snapshotExceptRenewal } from '../../../test/support/inspect';
import { seedStack } from '../../../test/support/items';
import { seedNeglectedPet } from '../../../test/support/metrics';
import { retiredByAdmin } from '../../../test/support/retirement';
import { seedMember } from '../../../test/support/seed';
import {
  helped,
  personOf,
  sendEmote,
  sendGift,
  sendHelp,
  told,
  visited,
} from '../../../test/support/social';
import { hookedStore } from '../../../test/support/store-hooks';
import {
  marks,
  SEEN,
  seedFriendshipEgg,
  seedMark,
  seedWallFact,
  sendSeen,
  WHILE_AWAY,
  whileAwayOf,
} from '../../../test/support/wall';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { RetryableStoreError, type Store } from '../../store/store';
import type { ReceivedFact } from '../activity/seen';
import type { ClanCarogotchi } from '../care/queries';
import { summariseWhileAway } from './while-away';

// What «Mientras no estabas» answers, its mark, its races and its queries. The acceptance tests are in
// `test/wall`.

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const MINUTE = 60_000;
const AUTO = { 'x-refresh': 'auto' };
const NONE = { visit: 0, help: 0, gift: 0, date: 0, emote: 0 };
const UNSEEN = '0a000000-0000-4000-8000-00000000000f';
const PAIR = 'f3000000-0000-4000-8000-000000000001';

const idOf = (last: number) => `7b1d4f0a-9c2e-4a51-8f3b-${String(last).padStart(12, '0')}`;
const [OWN, SECOND_OWN, NUBE, BRUMA] = [idOf(1), idOf(2), idOf(3), idOf(4)];

const seenOf = (ownerId: string, id: string): ClanCarogotchi => ({
  ownerId,
  mini: { id, name: null } as Mini,
  pendingTransitions: [],
});
const VISIBLE = [
  seenOf('gil', BRUMA),
  seenOf('gil', NUBE),
  seenOf('iris', OWN),
  seenOf('iris', SECOND_OWN),
];
const minis = (...ids: string[]) => ids.map((id) => ({ id, name: null }));

const fact = (
  seq: number,
  type: ReceivedFact['type'],
  actorMemberId: string,
  changes: Partial<ReceivedFact> = {},
): ReceivedFact => ({
  seq,
  type,
  actorMemberId,
  carogotchiId: OWN,
  otherCarogotchiId: null,
  clanDay: '2026-01-15',
  occurredAt: seq,
  payload: {},
  ...changes,
});
const date = (seq: number, other: string, changes: Partial<ReceivedFact> = {}) =>
  fact(seq, 'interaction.date', 'gil', {
    otherCarogotchiId: other,
    payload: { points: 2, level: 1 },
    ...changes,
  });
const egg = (seq: number, occurredAt: number, payload: object = {}) =>
  fact(seq, 'egg.granted', 'gil', {
    carogotchiId: null,
    occurredAt,
    payload: {
      friendshipId: PAIR,
      milestone: 2,
      ownCarogotchiId: OWN,
      otherCarogotchiId: NUBE,
      ...payload,
    },
  });
const summary = (facts: readonly ReceivedFact[], visible: readonly ClanCarogotchi[] = VISIBLE) =>
  summariseWhileAway(facts, visible, 'iris', 40);

describe('what the facts say', () => {
  it('R332, R333: the table of the contract', () => {
    const read = summary([
      fact(43, 'visit.made', 'noa', { clanDay: '2026-01-10' }),
      fact(44, 'interaction.help', 'noa'),
      fact(47, 'interaction.gift', 'gil', { clanDay: '2026-01-14' }),
      fact(50, 'interaction.emote', 'noa', { clanDay: '2026-01-13' }),
    ]);

    expect(read).toStrictEqual({
      upToSeq: 50,
      people: [
        {
          memberId: 'noa',
          counts: { ...NONE, visit: 1, help: 1, emote: 1 },
          clanDay: '2026-01-13',
          replyTo: null,
        },
        {
          memberId: 'gil',
          counts: { ...NONE, gift: 1 },
          clanDay: '2026-01-14',
          replyTo: BRUMA,
        },
      ],
      more: false,
      dates: [],
      eggs: [],
      gifted: new Set([OWN]),
    });
  });

  it('R332: without facts, the mark', () => {
    expect(summary([])).toStrictEqual({
      upToSeq: 40,
      people: [],
      more: false,
      dates: [],
      eggs: [],
      gifted: new Set(),
    });
  });

  it.each([
    [5, false],
    [6, true],
  ])('R333: of %i people, the last five, and `more` is %s', (count, more) => {
    // The first one to come is also the last to do something, so a cut before ordering would drop them.
    const facts = [
      ...Array.from({ length: count }, (_, at) => fact(41 + at, 'visit.made', `m${at}`)),
      fact(60, 'interaction.help', 'm0'),
    ];
    const read = summary(facts);
    const others = Array.from({ length: count - 1 }, (_, at) => `m${count - 1 - at}`);
    expect(read.people.map(({ memberId }) => memberId)).toEqual(['m0', ...others].slice(0, 5));
    expect(read.more).toBe(more);
  });

  it.each<[string, readonly ReceivedFact[], readonly ClanCarogotchi[], string | null]>([
    ['the one of the date', [date(41, NUBE)], VISIBLE, NUBE],
    ['that of the latest date', [date(41, NUBE), date(42, BRUMA)], VISIBLE, BRUMA],
    ['that of the latest date, the other way', [date(41, BRUMA), date(42, NUBE)], VISIBLE, NUBE],
    [
      'the first at home, and not that of an earlier date',
      [date(41, NUBE), date(42, UNSEEN)],
      VISIBLE,
      BRUMA,
    ],
    ['the first at home', [fact(41, 'interaction.help', 'gil')], VISIBLE, BRUMA],
    ['null for one with nobody at home', [date(41, NUBE)], [seenOf('iris', OWN)], null],
  ])('R334: `replyTo` is %s', (_what, facts, visible, replyTo) => {
    expect(summary(facts, visible).people.map((one) => one.replyTo)).toEqual([replyTo]);
  });

  it('R334: the date of somebody else does not count', () => {
    const facts = [date(41, NUBE), date(42, UNSEEN, { actorMemberId: 'noa' })];
    expect(summary(facts).people.map((one) => [one.memberId, one.replyTo])).toEqual([
      ['noa', null],
      ['gil', NUBE],
    ]);
  });

  it('R335: the last five dates that can be shown, in their order; `counts` has them all', () => {
    const facts = [
      ...[41, 42, 43, 44, 45, 46].map((seq) =>
        date(seq, NUBE, { payload: { level: seq - 41 }, clanDay: `2026-01-0${seq - 40}` }),
      ),
      date(47, UNSEEN),
      date(48, NUBE, { carogotchiId: UNSEEN }),
      date(49, NUBE, { payload: { level: 9 } }),
      date(50, NUBE, { payload: undefined }),
    ];
    const read = summary(facts);
    const [own, other] = minis(OWN, NUBE);
    expect(read.dates).toEqual(
      [1, 2, 3, 4, 5].map((level) => ({ own, other, level, clanDay: `2026-01-0${level + 1}` })),
    );
    expect(read.people[0]?.counts).toEqual({ ...NONE, date: 10 });
  });

  it('R336: an egg goes with a date of its instant and of its pair', () => {
    const key = `friendship:${PAIR}:2:iris`;
    const told = [{ key, ownCarogotchiId: OWN, otherCarogotchiId: NUBE }];
    const given = date(41, NUBE);
    expect(summary([given, egg(42, 41)]).eggs).toEqual(told);
    // Also if the hearts of the date cannot be read, or nobody sees the two any more.
    expect(summary([date(41, NUBE, { payload: null }), egg(42, 41)], []).eggs).toEqual(told);

    for (const facts of [
      [egg(42, 41)],
      [given, egg(42, 40)],
      [date(41, BRUMA), egg(42, 41)],
      [date(41, NUBE, { carogotchiId: SECOND_OWN }), egg(42, 41)],
      [fact(41, 'interaction.help', 'gil', { otherCarogotchiId: NUBE }), egg(42, 41)],
      [given, egg(42, 41, { milestone: 0 })],
      [given, { ...egg(42, 41), payload: undefined }],
    ]) {
      expect(summary(facts).eggs).toEqual([]);
    }
  });

  it('R332, R333: an egg makes nobody a row, and is read all the same', () => {
    expect(summary([egg(42, 41)])).toMatchObject({ upToSeq: 42, people: [], more: false });
  });

  it('R336: the eggs go in the order of their facts', () => {
    const facts = [date(41, NUBE), egg(42, 41, { milestone: 3 }), date(43, NUBE), egg(44, 43)];
    expect(summary(facts).eggs.map(({ key }) => key)).toEqual([
      `friendship:${PAIR}:3:iris`,
      `friendship:${PAIR}:2:iris`,
    ]);
  });

  it('R337: only a gift makes one `gifted`', () => {
    const facts = [
      fact(41, 'interaction.gift', 'gil'),
      fact(42, 'interaction.help', 'gil', { carogotchiId: SECOND_OWN }),
    ];
    expect(summary(facts).gifted).toEqual(new Set([OWN]));
  });
});

/** Iris is `other`, of the second Family, and Noa is the kid of the first. */
async function neighbours() {
  const { world, clock, phoneOf } = await setUp();
  const { kid: noa, tutor: gil, other: iris } = world;
  const brisa = await seedBaby(iris.id, { ...FULL, name: 'Brisa' });
  const musgo = await seedAdult(noa.id, { ...FULL, name: 'Musgo' });
  return { world, clock, phoneOf, noa, gil, iris, brisa, musgo };
}

/** The same phone, for which something happens after its query number `place` about the game, from 0. */
function afterQuery(phone: Browser, place: number, happens: () => Promise<unknown>) {
  const real = createD1Store(testEnv.DB);
  let asked = 0;
  const store: Store = {
    ping: () => real.ping(),
    commitBatch: (batch) => real.commitBatch(batch),
    query: (async (...args: Parameters<Store['query']>) => {
      // One at a time and in their order, so that what happens is between two of them.
      const isGame = !/\b(sessions|device_passes)\b/.test(args[0]);
      const mine = isGame ? asked++ : -1;
      const found = await real.query(...args);
      if (mine === place) await happens();
      return found;
    }) as Store['query'],
  };
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), asked: () => asked };
}

describe('the answer', () => {
  it('R328 to R338: is whole, with what the real commands leave', async () => {
    const { phoneOf, noa, iris, brisa, musgo } = await neighbours();
    await seedStack(noa.id, 'pelota', 1);
    await seedFriendship(musgo, brisa, 19);
    await seedUsage(iris.id, 2, TEST_NOW, 'emote');
    const hungry = await seedCarogotchi(iris.id, { stage: 'baby', ...EMPTY, name: 'Trébol' });
    const phone = await phoneOf('kid');
    await visited(phone, brisa.id);
    await helped(await sendHelp(phone, hungry.id, 'clean'));
    await success(await sendGift(phone, brisa.id, 'pelota'));
    await success(await sendEmote(phone, brisa.id, 'risa'));
    await dated(await sendDate(phone, brisa.id, musgo.id));

    const read = await whileAwayOf(await phoneOf('other'));

    const [own] = read.carogotchis.filter(({ id }) => id === brisa.id);
    const { gifted, ...mini } = own ?? { gifted: false };
    expect(gifted).toBe(true);
    const theirs = { own: mini, other: expect.objectContaining({ id: musgo.id, name: 'Musgo' }) };
    expect(read).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: iris.id,
      today: '2026-01-15',
      nextDayAt: Date.parse('2026-01-15T23:00:00Z'),
      upToSeq: expect.any(Number),
      eggs: [{ grantId: expect.any(String), speciesId: expect.any(String), ...theirs }],
      people: [
        {
          member: personOf(noa),
          counts: { visit: 1, help: 1, gift: 1, date: 1, emote: 1 },
          clanDay: '2026-01-15',
          replyTo: musgo.id,
        },
      ],
      more: false,
      dates: [{ ...theirs, level: expect.any(Number), clanDay: '2026-01-15' }],
      carogotchis: expect.any(Array),
      emotes: { used: 2, max: 5 },
    });
    expect(read.carogotchis.map((one) => [one.id, one.gifted])).toHaveLength(2);
    expect(read.carogotchis.find(({ id }) => id === hungry.id)?.gifted).toBe(false);
    expect(JSON.stringify(read)).not.toMatch(/occurredAt|recordedAt|"seq"|pelota|"risa/);

    // Whoever had the date is told of nothing: neither of what they did nor of their own egg.
    expect(await whileAwayOf(phone)).toMatchObject({ people: [], eggs: [], dates: [] });
  });

  it('R330: tells of no other type, of nothing of one`s own and of nobody else`s', async () => {
    const { phoneOf, noa, gil, iris, brisa, musgo } = await neighbours();
    const isTold: readonly ActivityType[] = [
      'visit.made',
      'interaction.help',
      'interaction.gift',
      'interaction.date',
      'interaction.emote',
    ];
    for (const type of (Object.keys(activityPayloadSchemas) as ActivityType[]).filter(
      (one) => !isTold.includes(one),
    )) {
      await seedWallFact(type, { actor: noa, owner: iris, pet: brisa, payload: {} });
    }
    for (const type of isTold) {
      await seedWallFact(type, { actor: iris, owner: iris, pet: brisa });
      await seedWallFact(type, { actor: iris, owner: noa, pet: musgo });
      await seedWallFact(type, { actor: gil, owner: noa, pet: musgo });
      await seedWallFact(type, { owner: iris, pet: brisa, actor: undefined });
    }
    await seedMark(iris.id, 3);

    const read = await whileAwayOf(await phoneOf('other'));

    expect(read).toMatchObject({ upToSeq: 3, people: [], more: false, dates: [], eggs: [] });
    expect(read.carogotchis.map(({ gifted }) => gifted)).toEqual([false]);
  });

  it.each([
    [WHILE_AWAY_FACTS, 0],
    [WHILE_AWAY_FACTS + 30, 30],
  ])('R332: of %i facts, 200 from the oldest by `seq`, and then %i', async (count, left) => {
    const { phoneOf, noa, iris, brisa } = await neighbours();
    const seqs: number[] = [];
    for (let nth = 0; nth < count; nth += 1) {
      // The later its `seq`, the longer ago it happened.
      const at = TEST_NOW - nth * MINUTE;
      const { seq } = await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa, at });
      seqs.push(seq);
    }
    const phone = await phoneOf('other');

    const first = await whileAwayOf(phone);
    expect(first.people[0]?.counts.visit).toBe(WHILE_AWAY_FACTS);
    expect(first.upToSeq).toBe(seqs[WHILE_AWAY_FACTS - 1]);

    await success(await sendSeen(phone, iris.id, first.upToSeq));
    const second = await whileAwayOf(phone);
    expect(second.people[0]?.counts.visit ?? 0).toBe(left);
    expect(second.upToSeq).toBe(seqs.at(-1));
  });

  it('R333: the names of now, also of who is retired, whose row has nobody to answer', async () => {
    const { world, phoneOf, noa, iris, brisa } = await neighbours();
    await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa });
    await retiredByAdmin(world, noa.id);

    const { people } = await whileAwayOf(await phoneOf('other'));

    expect(people).toMatchObject([{ member: personOf(noa), replyTo: null }]);
  });

  it('R333: five people, and more, each with their own name', async () => {
    const { world, phoneOf, iris, brisa } = await neighbours();
    const names = [
      'Invitada A',
      'Invitada B',
      'Invitada C',
      'Invitada D',
      'Invitada E',
      'Invitada F',
    ];
    const members = [];
    for (const name of names) {
      const member = await seedMember(world.familyA.id, { name });
      await seedWallFact('interaction.help', { actor: member, owner: iris, pet: brisa });
      members.push(personOf(member as Parameters<typeof personOf>[0]));
    }

    const read = await whileAwayOf(await phoneOf('other'));

    expect(read.people.map(({ member }) => member)).toEqual(
      members.reverse().slice(0, WHILE_AWAY_ROWS),
    );
    expect(read.more).toBe(true);
  });

  it('R336: an egg that waits, without one that rests; not one that is at home', async () => {
    const { phoneOf, noa, iris, brisa } = await neighbours();
    const nube = await seedResting(noa.id, TEST_NOW, { name: 'Nube' });
    const pair = { friend: noa, owner: iris, own: brisa, other: nube };
    for (const [milestone, isAtHome] of [false, true].entries()) {
      const at = TEST_NOW + milestone;
      await seedWallFact('interaction.date', {
        actor: noa,
        owner: iris,
        pet: brisa,
        other: nube,
        at,
      });
      await seedFriendshipEgg({ ...pair, at, milestone: milestone + 1, isAtHome });
    }
    // Another one that waits, which no friendship gave.
    await seedPendingEgg(iris.id);

    const read = await whileAwayOf(await phoneOf('other'));

    expect(read.eggs).toMatchObject([{ own: { id: brisa.id }, other: null }]);
    expect(read.dates).toEqual([]);
    expect(read.people[0]?.counts.date).toBe(2);
  });

  it('R337: those at home as they are now, in the order of Casa, and none that rests', async () => {
    const { phoneOf, noa, iris, brisa, musgo } = await neighbours();
    const sick = await seedNeglectedPet(iris.id, TEST_NOW - MINUTE);
    const first = await seedAdult(iris.id, { ...FULL, created_at: 1, name: 'Bruma' });
    const resting = await seedResting(iris.id);
    await seedWallFact('interaction.gift', { actor: noa, owner: iris, pet: resting });

    const { carogotchis, people } = await whileAwayOf(await phoneOf('other'));

    const expected = [first, brisa, sick].sort(
      (one, other) =>
        Number(one.created_at) - Number(other.created_at) || (one.id < other.id ? -1 : 1),
    );
    expect(carogotchis.map(({ id }) => id)).toEqual(expected.map(({ id }) => id));
    expect(carogotchis.find(({ id }) => id === sick.id)?.wellbeing).toBe('sick');
    expect(carogotchis.map(({ id }) => id)).not.toContain(musgo.id);
    expect(carogotchis.every(({ gifted }) => !gifted)).toBe(true);
    expect(people[0]?.counts.gift).toBe(1);
  });

  it.each([
    ['2027-01-04T12:00:00Z', '2027-01-04', '2027-01-04T23:00:00Z'],
    ['2027-01-04T23:00:00Z', '2027-01-05', '2027-01-05T23:00:00Z'],
    ['2027-03-28T10:00:00Z', '2027-03-28', '2027-03-28T22:00:00Z'],
  ])('R338: at %s it is %s, until %s', async (now, today, next) => {
    const { clock, phoneOf, iris } = await neighbours();
    await seedUsage(iris.id, 4, TEST_NOW, 'emote');
    clock.advance(Date.parse(now) - clock.now());
    await seedUsage(iris.id, 3, clock.now(), 'emote');
    await seedUsage(iris.id, 1, clock.now(), 'help');

    const read = await whileAwayOf(await phoneOf('other'));

    expect(read).toMatchObject({ today, nextDayAt: Date.parse(next), emotes: { used: 3 } });
  });
});

describe('the mark', () => {
  /** With `count` facts, whose `seq` go from 1. */
  async function withFacts(count: number) {
    const all = await neighbours();
    for (let nth = 0; nth < count; nth += 1) {
      await seedWallFact('visit.made', { actor: all.noa, owner: all.iris, pet: all.brisa });
    }
    return { ...all, phone: await all.phoneOf('other') };
  }
  const markOf = (memberId: string, last: number) => ({ member_id: memberId, last_seen_seq: last });

  it.each([
    [undefined, [0], 0],
    [undefined, [7], 7],
    [4, [3], 4],
    [4, [7, 5], 7],
    [4, [7, 7], 7],
    [4, [8], 8],
  ])('R339: at %s, with %j, it stays at %i', async (mark, arrive, stays) => {
    const { iris, noa, phone } = await withFacts(8);
    if (mark !== undefined) await seedMark(iris.id, mark);
    await seedMark(noa.id, 2);
    const { activity_seen: _marks, ...before } = await snapshotExceptRenewal();

    for (const upToSeq of arrive) {
      const { status, body } = await success(await sendSeen(phone, iris.id, upToSeq));
      expect([status, body]).toEqual([200, {}]);
    }

    const { activity_seen: after, ...rest } = await snapshotExceptRenewal();
    expect(rest).toEqual(before);
    expect(after).toHaveLength(2);
    expect(after).toEqual(expect.arrayContaining([markOf(iris.id, stays), markOf(noa.id, 2)]));
  });

  it('R329: refuses what has not happened yet and the profile of another, in its order', async () => {
    const { iris, noa, phone } = await withFacts(3);
    const refusal = async (memberId: string, upToSeq: number, changes = {}) =>
      told(await sendSeen(phone, memberId, upToSeq, changes));
    const invalid = (...fields: string[]) => ({
      status: 422,
      code: 'validation_failed',
      details: { fields },
    });
    const forbidden = { status: 403, code: 'forbidden' };

    expect(await refusal(iris.id, 4)).toEqual(invalid('upToSeq'));
    expect(await refusal(iris.id, Number.MAX_SAFE_INTEGER)).toEqual(invalid('upToSeq'));
    for (const upToSeq of [0, 3, 4]) expect(await refusal(noa.id, upToSeq)).toEqual(forbidden);
    expect(await refusal(noa.id, -1)).toEqual(invalid('upToSeq'));
    expect(await refusal(iris.id, 1, { commandId: UNSEEN })).toEqual(invalid('commandId'));
    expect(await marks()).toEqual([]);
  });

  it('R329: while nothing has happened, takes 0 and nothing over it', async () => {
    const { iris, phone } = await withFacts(0);
    expect((await sendSeen(phone, iris.id, 1)).status).toBe(422);
    expect((await sendSeen(phone, iris.id, 0)).status).toBe(200);
  });

  it('R327: neither route is for whoever has no session', async () => {
    const { iris } = await withFacts(1);
    const nobody = newBrowser();
    expect(await told(await nobody.get(WHILE_AWAY))).toMatchObject({ code: 'unauthenticated' });
    expect(await told(await sendSeen(nobody, iris.id, 1))).toMatchObject({
      code: 'unauthenticated',
    });
    expect(await marks()).toEqual([]);
  });

  it.each([
    [5, 7],
    [7, 5],
  ])(
    'R340: of two devices at once, %i overtaken by %i, the higher one stays',
    async (one, other) => {
      for (const mark of [undefined, 4]) {
        await resetDatabase();
        const { iris, phone, phoneOf } = await withFacts(8);
        if (mark !== undefined) await seedMark(iris.id, mark);
        const second = await phoneOf('other');
        const { store } = hookedStore({
          before: async () => success(await sendSeen(second, iris.id, other)),
        });

        await success(await sendSeen(sameBrowser(phone, { store }), iris.id, one));

        expect(await marks()).toEqual([markOf(iris.id, 7)]);
      }
    },
  );

  it('R340: ten at once leave one row, the highest', async () => {
    const { iris, phoneOf } = await withFacts(10);
    const phones = [await phoneOf('other'), await phoneOf('other')];
    const statuses = await Promise.all(
      [3, 10, 1, 7, 9, 2, 8, 4, 6, 5].map(
        async (upToSeq, nth) =>
          (await sendSeen(phones[nth % 2] as Browser, iris.id, upToSeq)).status,
      ),
    );
    expect(new Set(statuses)).toEqual(new Set([200]));
    expect(await marks()).toEqual([markOf(iris.id, 10)]);
  });

  it('R340: what is saved between the read and the mark is told the next time', async () => {
    const { iris, noa, brisa, phone } = await withFacts(2);
    const { upToSeq } = await whileAwayOf(phone);
    const long = TEST_NOW - 1000 * MINUTE;
    await seedWallFact('interaction.help', { actor: noa, owner: iris, pet: brisa, at: long });

    await success(await sendSeen(phone, iris.id, upToSeq));

    const { people } = await whileAwayOf(phone);
    expect(people.map(({ counts }) => counts)).toEqual([{ ...NONE, help: 1 }]);
  });

  it('R340: a batch that collides three times is a conflict, and saves nothing', async () => {
    const { iris, phone } = await withFacts(2);
    const hooked = hookedStore({
      once: false,
      before: async () => {
        throw new RetryableStoreError('invented');
      },
    });
    const response = await sendSeen(sameBrowser(phone, { store: hooked.store }), iris.id, 1);
    expect(await told(response)).toMatchObject({ status: 409, code: 'conflict' });
    expect(hooked.guardedBatches()).toBe(3);
    expect(await marks()).toEqual([]);
  });

  it('R341: one retired before the batch marks nothing and is told to enter', async () => {
    const { world, iris, phone } = await withFacts(2);
    const { store } = hookedStore({ before: () => retiredByAdmin(world, iris.id) });
    const response = await sendSeen(sameBrowser(phone, { store }), iris.id, 1);
    expect(await told(response)).toMatchObject({ status: 401, code: 'unauthenticated' });
    expect(await marks()).toEqual([]);
  });
});

describe('something that happens in the middle of a read', () => {
  /** Runs `happens` after each query of a read, one world for each, and checks what came of it. */
  async function between(
    check: (all: Awaited<ReturnType<typeof neighbours>>, place: number) => Promise<() => number>,
  ) {
    let queries = 1;
    for (let place = 0; place < queries; place += 1) {
      await resetDatabase();
      queries = (await check(await neighbours(), place))();
    }
    expect(queries).toBe(6);
  }

  it('R340: a date and its egg are told together, now or the next time, and once', async () => {
    await between(async (all, place) => {
      const { phoneOf, noa, iris, brisa, musgo } = all;
      await seedFriendship(musgo, brisa, 19);
      await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa });
      const friend = await phoneOf('kid');
      const phone = await phoneOf('other');
      const reader = afterQuery(phone, place, async () =>
        dated(await sendDate(friend, brisa.id, musgo.id)),
      );

      const first = await whileAwayOf(reader.phone);
      await success(await sendSeen(phone, iris.id, first.upToSeq));
      const second = await whileAwayOf(phone);

      const toldIn = [first, second].map(({ dates, eggs }) => [dates.length, eggs.length]);
      expect(toldIn, `after query ${place}`).toEqual(
        place === 0
          ? [
              [1, 1],
              [0, 0],
            ]
          : [
              [0, 0],
              [1, 1],
            ],
      );
      return reader.asked;
    });
  });

  it('R340: an egg that is brought home meanwhile is told as it was or not at all', async () => {
    await between(async (all, place) => {
      const { phoneOf, noa, iris, brisa, musgo } = all;
      const seed = { actor: noa, owner: iris, pet: brisa, other: musgo };
      await seedWallFact('interaction.date', seed);
      const { grant } = await seedFriendshipEgg({
        owner: iris,
        friend: noa,
        own: brisa,
        other: musgo,
      });
      const phone = await phoneOf('other');
      const reader = afterQuery(phone, place, async () =>
        success(await claimEgg(phone, String(grant.id)), 201),
      );

      const read = await whileAwayOf(reader.phone);

      if (place < 2) expect(read.eggs, `after query ${place}`).toEqual([]);
      expect(read.dates).toHaveLength(1);
      expect((await whileAwayOf(phone)).eggs).toEqual([]);
      return reader.asked;
    });
  });

  it('R334: one that goes to rest, or whose owner is retired, never breaks the answer', async () => {
    for (const leaves of ['rest', 'retire'] as const) {
      await between(async (all, place) => {
        const { world, phoneOf, noa, iris, brisa, musgo } = all;
        await seedBaby(noa.id, { ...FULL, name: 'Nube' });
        const seed = { actor: noa, owner: iris, pet: brisa, other: musgo };
        await seedWallFact('interaction.date', seed);
        const friend = await phoneOf('kid');
        const reader = afterQuery(await phoneOf('other'), place, async () =>
          leaves === 'rest'
            ? success(await sendToRest(friend, musgo.id))
            : retiredByAdmin(world, noa.id),
        );

        const { people, dates } = await whileAwayOf(reader.phone);

        expect(people).toHaveLength(1);
        // Both come from the same read of the Carogotchis, so they agree.
        expect(dates.length === 1).toBe(people[0]?.replyTo === musgo.id);
        return reader.asked;
      });
    }
  });
});

describe('what it costs and what it leaves', () => {
  it('R342: six queries for any Clan, each by its index and none that sorts the facts', async () => {
    const { world, phoneOf, noa, iris, brisa, musgo } = await neighbours();
    const seedTen = async () => {
      for (let nth = 0; nth < 10; nth += 1) {
        await seedWallFact('interaction.date', {
          actor: noa,
          owner: iris,
          pet: brisa,
          other: musgo,
        });
      }
    };
    await seedTen();
    const { phone, asked } = watched(await phoneOf('other'));
    const cost = async () => {
      asked.length = 0;
      await whileAwayOf(phone, AUTO);
      const game = asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/.test(sql));
      const plans = new Map<string, string[]>();
      for (const { sql, values } of game) {
        const { results } = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
          .bind(...values)
          .all<{ detail: string }>();
        const table = /\bFROM (\w+)/.exec(sql)?.[1] ?? '';
        plans.set(
          table,
          results.map(({ detail }) => detail),
        );
      }
      expect(plans.get('activity')).toEqual([
        'SEARCH a USING INDEX activity_owner_seq (owner_member_id=? AND seq>?)',
        'CORRELATED SCALAR SUBQUERY 1',
        'SEARCH d USING INDEX activity_occurred (occurred_at=?)',
      ]);
      expect(plans.get('grants')).toEqual([
        'SEARCH grants USING INDEX grants_member (member_id=? AND status=?)',
      ]);
      expect(plans.get('activity_seen')).toEqual([
        expect.stringMatching(/^SEARCH activity_seen USING INDEX \w+ \(member_id=\?\)$/),
      ]);
      return game.length;
    };

    expect(await cost()).toBe(6);
    await seedMany(world.otherTutor.id, 60, TEST_NOW, { stage: 'baby' });
    for (let nth = 0; nth < 30; nth += 1) {
      const member = await seedMember(world.familyA.id, { name: `Invitado ${nth}` });
      await seedWallFact('visit.made', { actor: member, owner: iris, pet: brisa });
    }
    for (let nth = 0; nth < 20; nth += 1) await seedTen();
    expect(await cost()).toBe(6);
  });

  it('R339, R379: a mark is two queries and one batch, and one if it does not go up', async () => {
    const { phoneOf, noa, iris, brisa } = await neighbours();
    const { seq } = await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa });
    const { phone, asked } = watched(await phoneOf('other'));
    const tables = async (upToSeq: number) => {
      asked.length = 0;
      await success(await sendSeen(phone, iris.id, upToSeq));
      const game = asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/.test(sql));
      return game.map(({ sql }) => /\bFROM (\w+)/.exec(sql)?.[1]);
    };
    expect(await tables(0)).toEqual(['activity_seen']);
    expect(await tables(seq)).toEqual(['activity_seen', 'activity']);
    expect(await tables(seq)).toEqual(['activity_seen']);
  });

  it('R328, R344: the read writes nothing, and the log has neither the mark nor who', async () => {
    const { phoneOf, noa, iris, brisa } = await neighbours();
    await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa });
    const phone = await phoneOf('other');
    await expectOnlyRead(phone, WHILE_AWAY);
    expect(await marks()).toEqual([]);
    const logged = captureConsole();

    await whileAwayOf(phone, AUTO);
    await sendSeen(phone, iris.id, 1);
    await sendSeen(phone, iris.id, 987_654);

    expect(logged.lines).toHaveLength(3);
    expect(logged.text()).toContain(`"route":"${WHILE_AWAY}"`);
    expect(logged.text()).toContain(`"route":"${SEEN}"`);
    expect(logged.text()).not.toMatch(/upToSeq|memberId|987654/);
    for (const { id, display_name: name } of [noa, iris]) {
      expect(logged.text()).not.toContain(id);
      expect(logged.text()).not.toContain(name);
    }
  });
});
