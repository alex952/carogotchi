/**
 * «Who may, and what goes in» of CONTRACTS-8.2.md (R327 to R329), what a Member learns (R344) and the log
 * (AD-16).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { success } from '../support/adoption';
import { ORIGIN } from '../support/app';
import { newBrowser } from '../support/browser';
import { expectOnlyRead, REFUSED, refusedPhone } from '../support/carodex';
import { seedResting } from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal } from '../support/inspect';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { LOG_KEYS } from '../support/seams';
import { CLAN, LIMITS, told } from '../support/social';
import {
  marks,
  SEEN,
  seedFriendshipEgg,
  seedMark,
  seedWallFact,
  sendSeen,
  WALL,
  WHILE_AWAY,
  whileAwayOf,
} from '../support/wall';
import { AN_UNKNOWN_ID } from '../support/world';
import { EVERYBODY } from './setup';
import { lastSeqNow, NOW, namesIn, returning } from './while-away-setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UNAUTHENTICATED = { status: 401, code: 'unauthenticated' };
const FORBIDDEN = { status: 403, code: 'forbidden' };
const invalid = (...fields: string[]) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields },
});

/** Noa has visited Brisa, and Iris has helped Musgo. */
async function visitedBoth() {
  const context = await returning();
  const { iris, noa, musgo, did } = context;
  await did(noa, 'visit.made');
  await seedWallFact('interaction.help', { actor: iris, owner: noa, pet: musgo });
  return context;
}

describe('whoever has not entered (R327)', () => {
  it.each(REFUSED)('E08-REQ-31, E08-REQ-39: %s: %i %s', async (who, status, code) => {
    const { world, iris } = await visitedBoth();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    expect(await told(await phone.get(WHILE_AWAY))).toEqual({ status, code });
    for (const [memberId, upToSeq] of [
      [iris.id, 1],
      [world.admin.id, 0],
      // Whether there is such a `seq` is not told either.
      [AN_UNKNOWN_ID, 99],
    ] as const) {
      expect(await told(await sendSeen(phone, memberId, upToSeq))).toEqual({ status, code });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E08-REQ-31, E08-REQ-39: whoever is retired has no session left', async () => {
    const { iris, phone, retire } = await visitedBoth();
    await retire(iris.id);

    expect(await told(await phone.get(WHILE_AWAY))).toEqual(UNAUTHENTICATED);
    expect(await told(await sendSeen(phone, iris.id, 1))).toEqual(UNAUTHENTICATED);
    expect(await marks()).toEqual([]);
  });
});

describe('whoever has entered (R327)', () => {
  it.each(EVERYBODY)(
    'E08-REQ-31, E08-REQ-39: %s reads what is of them and moves only their mark',
    async (who) => {
      const { world, phoneOf } = await visitedBoth();
      const phone = await phoneOf(who);
      const told = { kid: ['Clara'], other: ['Bruno'], tutor: [], admin: [], otherTutor: [] }[who];

      const read = await whileAwayOf(phone);
      expect(read.memberId).toBe(world[who].id);
      expect(namesIn(read)).toEqual(told);
      const { upToSeq } = read;
      const marked = await success(await sendSeen(phone, world[who].id, upToSeq));

      expect(marked.body).toStrictEqual({});
      expect(await marks()).toEqual([{ member_id: world[who].id, last_seen_seq: upToSeq }]);
    },
  );

  it.each(['other', 'otherTutor'] as const)(
    'E08-REQ-31, E08-REQ-39: %s does not need a recent PIN',
    async (who) => {
      const { world } = await visitedBoth();
      const phone = newBrowser();
      await signInAs(phone, world[who], world.codeB.id, 'stale');

      const { memberId, upToSeq } = await whileAwayOf(phone);
      expect(memberId).toBe(world[who].id);
      await success(await sendSeen(phone, memberId, upToSeq));
    },
  );
});

describe('the answer of the `GET` (R328)', () => {
  it('E08-REQ-31: whole, for somebody to whom nothing has happened', async () => {
    const { phoneOf, gil } = await returning();

    expect(await whileAwayOf(await phoneOf('tutor'))).toStrictEqual({
      serverNow: NOW,
      memberId: gil.id,
      today: '2026-01-15',
      nextDayAt: Date.UTC(2026, 0, 15, 23),
      upToSeq: 0,
      eggs: [],
      people: [],
      more: false,
      dates: [],
      carogotchis: [],
      emotes: { used: 0, max: LIMITS.emote },
    });
  });

  it('E08-REQ-31: takes no query, and does not look at what comes in one', async () => {
    const { phone, noa } = await visitedBoth();
    const usual = await whileAwayOf(phone);
    expect(usual.people, 'control').toHaveLength(1);

    for (const query of [`memberId=${noa.id}`, 'upToSeq=1', 'after=1&limit=0', 'scope=clan', '=']) {
      const { body } = await success(await phone.get(`${WHILE_AWAY}?${query}`));
      expect(body, query).toStrictEqual(usual);
    }
  });

  it('E08-REQ-32: it never writes, neither the mark nor what time has changed', async () => {
    const { phone, iris } = await visitedBoth();
    const sick = await seedNeglectedPet(iris.id, NOW - 5 * MINUTE);
    const { carogotchis } = await whileAwayOf(phone);
    expect(carogotchis.find(({ id }) => id === sick.id)?.wellbeing, 'control').toBe('sick');

    await expectOnlyRead(phone, WHILE_AWAY);
    await seedMark(iris.id, 1);
    await expectOnlyRead(phone, WHILE_AWAY);
  });
});

describe('the body of the `POST` (R329)', () => {
  const BODIES: readonly [string, object, string][] = [
    ['no memberId', { memberId: undefined }, 'memberId'],
    ['a memberId that is not a UUID', { memberId: 'iris' }, 'memberId'],
    ['no upToSeq', { upToSeq: undefined }, 'upToSeq'],
    ['a null upToSeq', { upToSeq: null }, 'upToSeq'],
    ['a negative upToSeq', { upToSeq: -1 }, 'upToSeq'],
    ['one with decimals', { upToSeq: 0.5 }, 'upToSeq'],
    ['one in a text', { upToSeq: '1' }, 'upToSeq'],
    ['one that is not safe', { upToSeq: 2 ** 53 }, 'upToSeq'],
    ['a commandId', { commandId: AN_UNKNOWN_ID }, 'commandId'],
    ['any other key', { seenAt: 1 }, 'seenAt'],
  ];

  it.each(BODIES)('E08-REQ-39: %s: refused before the session', async (_, changes, field) => {
    const { world, phone, iris } = await visitedBoth();
    const phones = [
      newBrowser(),
      await refusedPhone(world, 'a Member with a temporary PIN'),
      phone,
    ];
    const before = await snapshot();

    for (const one of phones) {
      expect(await told(await sendSeen(one, iris.id, 1, changes))).toEqual(invalid(field));
    }

    expect(await snapshot(), 'not even the session is renewed').toEqual(before);
  });

  it.each([
    ['missing', undefined],
    ['of elsewhere', 'https://example.com'],
    ['null', 'null'],
  ])('E08-REQ-39: an `Origin` that is %s goes before all the rest', async (_, origin) => {
    const { phone, iris } = await visitedBoth();
    const before = await snapshot();

    for (const body of [{ memberId: iris.id, upToSeq: 1 }, { memberId: 'iris' }]) {
      for (const cookie of [cookiesOf(phone), '']) {
        const sent = await phone.app.request(SEEN, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie, ...(origin && { origin }) },
          body: JSON.stringify(body),
        });
        expect(await told(sent)).toEqual(FORBIDDEN);
      }
    }
    expect(await snapshot()).toEqual(before);

    // The control: with the right one, the same request is accepted.
    const sent = await phone.app.request(SEEN, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: cookiesOf(phone), origin: ORIGIN },
      body: JSON.stringify({ memberId: iris.id, upToSeq: 1 }),
    });
    expect(sent.status).toBe(200);
  });

  it.each(['kid', 'admin', 'otherTutor'] as const)(
    'E08-REQ-39 (D-E08-11): %s cannot mark for another, whatever `upToSeq` is',
    async (who) => {
      const { iris, phoneOf } = await visitedBoth();
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      for (const memberId of [iris.id, AN_UNKNOWN_ID]) {
        for (const upToSeq of [0, 1, 2, 3, 99]) {
          const sent = await sendSeen(phone, memberId, upToSeq, {});
          expect(await told(sent), String(upToSeq)).toEqual(FORBIDDEN);
        }
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E08-REQ-40 (R379): not over the last fact that she can be told of, whatever else there is', async () => {
    const { phone, iris } = await visitedBoth();
    const last = await lastSeqNow();
    const { upToSeq: lastTold } = await whileAwayOf(phone);
    expect(lastTold, 'control: the last one is not told').toBe(last - 1);
    const before = await snapshotExceptRenewal();

    for (const upToSeq of [last, last + 1, last + 100, Number.MAX_SAFE_INTEGER]) {
      expect(await told(await sendSeen(phone, iris.id, upToSeq))).toEqual(invalid('upToSeq'));
    }
    expect(await snapshotExceptRenewal()).toEqual(before);

    await success(await sendSeen(phone, iris.id, lastTold));
    expect(await marks()).toEqual([{ member_id: iris.id, last_seen_seq: lastTold }]);
  });

  it('E08-REQ-40 (R379): what the others do, and what she does herself, changes no answer', async () => {
    const { phone, iris, noa, gil, brisa, musgo } = await visitedBoth();
    const { upToSeq: seen } = await whileAwayOf(phone);
    await success(await sendSeen(phone, iris.id, seen));
    const answers = async () => {
      const got = [];
      for (let ahead = 0; ahead < 12; ahead += 1) {
        got.push((await sendSeen(phone, iris.id, seen + ahead)).status);
      }
      return got;
    };
    const quiet = [200, ...Array(11).fill(422)];
    expect(await answers()).toEqual(quiet);

    await seedWallFact('care.performed', { actor: noa, pet: musgo });
    await seedWallFact('visit.made', { actor: gil, owner: noa, pet: musgo });
    expect(await answers()).toEqual(quiet);
    // Nor can she count what is between two things of her own, by the `seq` of the last one.
    await seedWallFact('care.performed', { actor: iris, pet: brisa });
    await seedWallFact('carogotchi.became_sad', { owner: iris, pet: brisa });
    expect(await answers()).toEqual(quiet);

    // What the next read tells her of, she can mark.
    await seedWallFact('visit.made', { actor: noa, owner: iris, pet: brisa });
    const next = (await whileAwayOf(phone)).upToSeq;
    expect((await answers()).lastIndexOf(200)).toBe(next - seen);
  });

  it('E08-REQ-39: while the Activity is empty its last `seq` is 0', async () => {
    const { phone, iris } = await returning();

    expect(await told(await sendSeen(phone, iris.id, 1))).toEqual(invalid('upToSeq'));
    expect(await marks()).toEqual([]);
    await success(await sendSeen(phone, iris.id, 0));
    expect(await marks()).toEqual([{ member_id: iris.id, last_seen_seq: 0 }]);
  });
});

const cookiesOf = ({ jar }: { jar: ReadonlyMap<string, string> }) =>
  [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

/** Every key of an answer, at any depth. */
function keysIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysIn);
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) => [key, ...keysIn(inner)]);
}

describe('what a Member learns (R344)', () => {
  /** Noa has a date with Brisa, which gives an egg, and gives her a toy; Gil helps Musgo. */
  async function busy() {
    const context = await returning();
    const { iris, noa, gil, brisa, musgo, did, dateOf } = context;
    const ats = [1, 2, 3].map((minutes) => NOW - minutes * MINUTE) as [number, number, number];
    const date = await dateOf(3, { at: ats[0] });
    const egg = await seedFriendshipEgg({
      owner: iris,
      friend: noa,
      own: brisa,
      other: musgo,
      at: ats[0],
    });
    const gift = await did(noa, 'interaction.gift', { at: ats[1] });
    const emote = await did(noa, 'interaction.emote', { payload: { emoteId: 'hola' }, at: ats[1] });
    const ofNoa = await seedWallFact('interaction.help', {
      actor: gil,
      owner: noa,
      pet: musgo,
      at: ats[2],
    });
    return { ...context, ats, facts: [date, egg.fact, gift, emote, ofNoa], ofNoa };
  }

  it('E08-REQ-52 (INV-1): only of what is theirs, whoever asks', async () => {
    const { phoneOf, world } = await busy();
    const readers = { kid: ['Tutora'], other: ['Bruno'], tutor: [], admin: [], otherTutor: [] };

    for (const who of EVERYBODY) {
      const read = await whileAwayOf(await phoneOf(who));
      expect(namesIn(read), who).toEqual(readers[who]);
      expect(read.eggs, who).toHaveLength(who === 'other' ? 1 : 0);
      expect(read.dates, who).toHaveLength(who === 'other' ? 1 : 0);
      expect(read.memberId).toBe(world[who].id);
    }
    const raw = await (await (await phoneOf('other')).get(WHILE_AWAY)).text();
    for (const secret of [world.tutor.id, 'Tutora']) expect(raw).not.toContain(secret);
  });

  it('E08-REQ-52 (R-E08-01): no hour, no `seq`, no detail and no id of a fact goes out', async () => {
    const { phone, ats, facts } = await busy();
    const text = await (await phone.get(WHILE_AWAY)).text();
    const { serverNow, nextDayAt, upToSeq, ...rest } = JSON.parse(text) as Record<string, unknown>;

    expect({ serverNow, nextDayAt, upToSeq }).toEqual({
      serverNow: NOW,
      nextDayAt: Date.UTC(2026, 0, 15, 23),
      upToSeq: 4,
    });
    const allowed = [
      ...['memberId', 'today', 'eggs', 'people', 'more', 'dates', 'carogotchis', 'emotes'],
      ...['grantId', 'speciesId', 'own', 'other', 'level', 'clanDay', 'member', 'counts'],
      ...['replyTo', 'id', 'displayName', 'avatarId', 'visit', 'help', 'gift', 'date', 'emote'],
      ...['stage', 'name', 'wellbeing', 'asleep', 'version', 'gifted', 'used', 'max'],
    ];
    expect([...new Set(keysIn(rest))].sort()).toEqual([...allowed].sort());
    for (const at of ats) expect(text).not.toContain(String(at));
    for (const { id } of facts) expect(text).not.toContain(id);
    for (const detail of ['hola', 'tirita', 'friendship']) expect(text).not.toContain(detail);
  });

  it('E08-REQ-52 (INV-6): nobody is told that somebody has seen it', async () => {
    const { phone, phoneOf, iris } = await busy();
    const readAll = async () => {
      const answers = [];
      for (const who of ['kid', 'tutor', 'admin', 'otherTutor'] as const) {
        const other = await phoneOf(who);
        for (const url of [WHILE_AWAY, CLAN, `${WALL}?scope=clan`, `${WALL}?scope=family`]) {
          answers.push((await success(await other.get(url))).body);
        }
      }
      return answers;
    };
    const before = await readAll();

    await success(await sendSeen(phone, iris.id, (await whileAwayOf(phone)).upToSeq));

    expect((await whileAwayOf(phone)).people, 'control').toEqual([]);
    expect(await readAll()).toEqual(before);
  });

  it('E08-REQ-52: nothing says why there is nobody to answer to', async () => {
    const { phone, noa, gil, did, retire } = await returning();
    await seedResting(gil.id);
    await did(gil, 'visit.made');
    await did(noa, 'visit.made');
    await retire(noa.id);

    const [retired, without] = (await whileAwayOf(phone)).people;
    expect(retired?.member.id).toBe(noa.id);
    expect(retired).toStrictEqual({ ...without, member: retired?.member });
    expect(retired?.replyTo).toBeNull();
  });
});

it('AD-16 (R344): the log has both routes, without `upToSeq`, `memberId` or any name', async () => {
  const { phone, iris, noa, brisa, musgo, dateOf } = await returning();
  await dateOf(2);
  const logs = captureConsole();
  const FAR = 987_654_321;

  await whileAwayOf(phone);
  await sendSeen(phone, iris.id, 1);
  await sendSeen(phone, iris.id, FAR);
  await sendSeen(phone, noa.id, 1);
  await sendSeen(phone, 'not-an-id', 1);
  await newBrowser().get(WHILE_AWAY);
  await sendSeen(newBrowser(), iris.id, 1);

  const records = logs.lines.flat() as Record<string, unknown>[];
  expect(records.map((record) => record[LOG_KEYS.status])).toEqual([
    200, 200, 422, 403, 422, 401, 401,
  ]);
  const allowed: string[] = Object.values(LOG_KEYS);
  for (const [index, record] of records.entries()) {
    expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    expect(String(record[LOG_KEYS.route])).toMatch(
      [0, 5].includes(index) ? /^(GET )?\/api\/while-away$/ : /^(POST )?\/api\/while-away\/seen$/,
    );
  }
  for (const secret of [
    ...['upToSeq', 'memberId', 'not-an-id', String(FAR)],
    ...[iris.id, noa.id, brisa.id, musgo.id],
    ...[iris.display_name, noa.display_name, 'Brisa', 'Musgo'],
  ]) {
    expect(logs.text(), secret).not.toContain(secret);
  }
});
