/** «Marking it as seen» of CONTRACTS-8.2.md (R331, R339 to R341). */
import { beforeEach, describe, expect, it } from 'vitest';
import { overtaken } from '../collection/setup';
import { sameBrowser } from '../support/admin';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { claimEgg, DAILY_MAX, seedUsage } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { ROOMY } from '../support/friendship';
import { snapshotExceptRenewal, update } from '../support/inspect';
import { MINUTE } from '../support/metrics';
import { createD1Store, RetryableStoreError, type Store } from '../support/seams';
import { helped, sendHelp, told } from '../support/social';
import { hookedStore } from '../support/store-hooks';
import {
  marks,
  seedFriendshipEgg,
  seedMark,
  seedWallFact,
  sendSeen,
  WHILE_AWAY,
  whileAwayOf,
} from '../support/wall';
import { DAY } from '../support/world';
import { countsOf, NOW, returning } from './while-away-setup';

beforeEach(resetDatabase);

/** Sixty facts, so that 57 exists, and what the mark of Iris is, or null without a row. */
async function sixty() {
  const context = await returning();
  const { iris, fillTo } = context;
  await fillTo(60);
  const mark = async () =>
    (await marks()).find(({ member_id }) => member_id === iris.id)?.last_seen_seq ?? null;
  const send = (phone: Browser, upToSeq: number) => sendSeen(phone, iris.id, upToSeq);
  return { ...context, mark, send };
}

const invalidSeq = {
  status: 422,
  code: 'validation_failed',
  details: { fields: ['upToSeq'] },
};

describe('up to where it goes (R339)', () => {
  it.each<[number | null, number[], number]>([
    [null, [0], 0],
    [null, [57], 57],
    [null, [57, 0], 57],
    [40, [30], 40],
    [40, [40], 40],
    [40, [41], 41],
    [40, [57, 52], 57],
    [40, [57, 57], 57],
    [40, [52, 57], 57],
    [40, [60], 60],
  ])('E08-REQ-39: with %s, %j arrive and it is %i', async (before, arrive, after) => {
    const { phone, iris, noa, send } = await sixty();
    await seedMark(noa.id, 12);
    if (before !== null) await seedMark(iris.id, before);

    for (const upToSeq of arrive) {
      expect((await success(await send(phone, upToSeq))).body).toStrictEqual({});
    }

    expect(await marks()).toHaveLength(2);
    expect(await marks()).toEqual(
      expect.arrayContaining([
        { member_id: iris.id, last_seen_seq: after },
        { member_id: noa.id, last_seen_seq: 12 },
      ]),
    );
  });

  it('E08-REQ-39: with 40, one over the last `seq` is refused and it is still 40', async () => {
    const { phone, iris, send, mark } = await sixty();
    await seedMark(iris.id, 40);
    expect(await told(await send(phone, 61))).toEqual(invalidSeq);
    expect(await mark()).toBe(40);
  });

  it('E08-REQ-39: it leaves no fact, no receipt, no use and nothing else', async () => {
    const { phone, send } = await sixty();
    const { activity_seen: _, ...before } = await snapshotExceptRenewal();

    for (const upToSeq of [0, 57, 57, 52]) await success(await send(phone, upToSeq));

    const { activity_seen: after, ...rest } = await snapshotExceptRenewal();
    expect(after).toHaveLength(1);
    expect(rest).toEqual(before);
  });

  it('E08-REQ-39: it is not one of the 400 commands of the day', async () => {
    const { phone, iris, send, mark } = await sixty();
    await seedUsage(iris.id, DAILY_MAX);
    await success(await send(phone, 57));
    expect(await mark()).toBe(57);
  });
});

describe('what is seen (R331)', () => {
  it('E08-REQ-39: reading marks nothing, and what was read is told until it is marked', async () => {
    const { phone, phoneOf, iris, noa, did } = await returning();
    const { seq } = await did(noa, 'visit.made');
    const first = await whileAwayOf(phone);
    expect(await whileAwayOf(phone)).toStrictEqual(first);
    expect(await marks()).toEqual([]);

    await success(await sendSeen(phone, iris.id, first.upToSeq));

    // On all their devices.
    for (const device of [phone, await phoneOf('other')]) {
      expect(await whileAwayOf(device)).toMatchObject({ upToSeq: seq, people: [], eggs: [] });
    }
  });

  it('E08-REQ-68: whoever was there before is told of all that has happened, and a new one, nothing', async () => {
    const { phone, phoneOf, noa, did } = await returning();
    await did(noa, 'visit.made', { at: NOW - 60 * DAY });
    await did(noa, 'interaction.help');
    expect(await marks()).toEqual([]);

    expect((await whileAwayOf(phone)).people).toMatchObject([
      { counts: countsOf({ visit: 1, help: 1 }) },
    ]);
    expect(await whileAwayOf(await phoneOf('otherTutor'))).toMatchObject({
      upToSeq: 0,
      people: [],
    });
  });
});

/** A store that runs `happens` right after each query about the game, by its place from 0. */
function afterQuery(phone: Browser, place: number, happens: () => Promise<unknown>) {
  const real = createD1Store(testEnv.DB);
  let asked = 0;
  const store: Store = {
    ping: () => real.ping(),
    commitBatch: (batch) => real.commitBatch(batch),
    query: (async (...args: Parameters<Store['query']>) => {
      const found = await real.query(...args);
      if (!/\b(sessions|device_passes)\b/i.test(args[0])) {
        asked += 1;
        if (asked === place + 1) await happens();
      }
      return found;
    }) as Store['query'],
  };
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), asked: () => asked };
}

describe('at the same time as something else (R340)', () => {
  it.each([null, 40])(
    'E08-REQ-50: with %s, two devices mark 57 and 52 at once: 57, and 200 for both',
    async (before) => {
      for (const [slow, quick] of [
        [52, 57],
        [57, 52],
      ] as const) {
        await resetDatabase();
        const { phone, phoneOf, iris, send, mark } = await sixty();
        if (before !== null) await seedMark(iris.id, before);
        const other = await phoneOf('other');
        const late = overtaken(phone, async () => success(await send(other, quick)));

        await success(await send(late.phone, slow));

        expect(await marks()).toHaveLength(1);
        expect(await mark()).toBe(57);
      }
    },
  );

  it('E08-REQ-50: many first marks together: one row, the highest', async () => {
    const { phone, phoneOf, send, mark } = await sixty();
    const other = await phoneOf('other');
    const sent = await Promise.all(
      [52, 57, 3, 56, 0].map((seq, index) => send(index % 2 ? phone : other, seq)),
    );
    expect(sent.map(({ status }) => status)).toEqual([200, 200, 200, 200, 200]);
    expect(await marks()).toHaveLength(1);
    expect(await mark()).toBe(57);
  });

  it('E08-REQ-50: a help and a change of long ago between the read and the mark come next', async () => {
    const { phone, phoneOf, iris, noa, gil, brisa, did } = await returning();
    await update('carogotchis', brisa.id, ROOMY);
    await did(noa, 'visit.made');
    const read = await whileAwayOf(phone);
    await helped(await sendHelp(await phoneOf('tutor'), brisa.id, 'feed'));
    await did(noa, 'interaction.emote', { at: NOW - 9 * DAY });

    await success(await sendSeen(phone, iris.id, read.upToSeq));

    expect((await whileAwayOf(phone)).people).toMatchObject([
      { member: { id: noa.id }, counts: countsOf({ emote: 1 }) },
      { member: { id: gil.id }, counts: countsOf({ help: 1 }) },
    ]);
  });

  it('E08-REQ-50: one that is saved while it is read is told, or is over `upToSeq`', async () => {
    let queries = 1;
    for (let place = 0; place < queries; place += 1) {
      await resetDatabase();
      const { phone, noa, gil, did } = await returning();
      await did(noa, 'visit.made');
      let late = 0;
      const reader = afterQuery(phone, place, async () => {
        late = (await did(gil, 'interaction.help')).seq;
      });

      const { people, upToSeq } = await whileAwayOf(reader.phone);

      queries = reader.asked();
      const isTold = people.some(({ member }) => member.id === gil.id);
      expect(upToSeq, `after query ${place}`).toBe(isTold ? late : late - 1);
    }
    expect(queries, 'control').toBeGreaterThan(2);
  });

  it('E08-REQ-39: a device that still shows the summary says «¡Vale!» and changes nothing', async () => {
    const { phone, phoneOf, iris, noa, did } = await returning();
    const stale = await phoneOf('other');
    await did(noa, 'visit.made');
    const shown = await whileAwayOf(stale);
    await did(noa, 'interaction.help');
    const newer = await whileAwayOf(phone);
    await success(await sendSeen(phone, iris.id, newer.upToSeq));

    await success(await sendSeen(stale, iris.id, shown.upToSeq));

    expect(await marks()).toEqual([{ member_id: iris.id, last_seen_seq: newer.upToSeq }]);
    expect(await whileAwayOf(stale)).toMatchObject({ people: [], upToSeq: newer.upToSeq });
  });

  it('E08-REQ-50: an egg that is brought home after the mark, or before the read, is not told of', async () => {
    const { phone, iris, noa, brisa, musgo, dateOf } = await returning();
    const eggOf = async (at: number) => {
      await dateOf(1, { at });
      return seedFriendshipEgg({ owner: iris, friend: noa, own: brisa, other: musgo, at });
    };
    const first = await eggOf(NOW - MINUTE);
    expect((await claimEgg(phone, first.grant.id)).status).toBe(201);
    const second = await eggOf(NOW);
    const read = await whileAwayOf(phone);
    expect(read.eggs.map(({ grantId }) => grantId)).toEqual([second.grant.id]);

    await success(await sendSeen(phone, iris.id, read.upToSeq));
    expect((await claimEgg(phone, second.grant.id)).status).toBe(201);
    expect(await whileAwayOf(phone)).toMatchObject({ eggs: [], people: [], dates: [] });
  });

  it('E08-REQ-50: a batch that collides three times is `conflict`, and twice is not', async () => {
    const { phone, send, mark } = await sixty();
    const colliding = (times: number) => {
      let left = times;
      const hooked = hookedStore({
        once: false,
        before: async () => {
          left -= 1;
          if (left >= 0) throw new RetryableStoreError('invented');
        },
      });
      const { clock, seed } = phone.app;
      return { ...hooked, phone: sameBrowser(phone, { store: hooked.store, clock, seed }) };
    };
    const before = await snapshotExceptRenewal();
    const lost = colliding(Number.POSITIVE_INFINITY);

    expect(await told(await send(lost.phone, 57))).toEqual({ status: 409, code: 'conflict' });
    expect(lost.guardedBatches()).toBe(3);
    expect(await snapshotExceptRenewal()).toEqual(before);

    await success(await send(colliding(2).phone, 57));
    expect(await mark()).toBe(57);
  });
});

describe('whoever is retired (R341)', () => {
  it('E08-REQ-50: has the mark that they had when they are reactivated', async () => {
    const { noa, gil, musgo, retire, comeBack } = await returning();
    const seed = { actor: gil, owner: noa, pet: musgo };
    const { seq } = await seedWallFact('visit.made', seed);
    await seedMark(noa.id, seq);
    await retire(noa.id);
    expect(await marks()).toEqual([{ member_id: noa.id, last_seen_seq: seq }]);
    await seedWallFact('interaction.help', seed);

    const phone = await comeBack();

    expect(await marks()).toEqual([{ member_id: noa.id, last_seen_seq: seq }]);
    expect((await whileAwayOf(phone)).people).toMatchObject([
      { member: { id: gil.id }, counts: countsOf({ help: 1 }) },
    ]);
  });

  it.each(['renewed', 'before'] as const)(
    'E08-REQ-50: retired while they mark (%s): `unauthenticated` or 200, and nothing else changes',
    async (when) => {
      const { phone, iris, retire, send } = await sixty();
      const hooked = hookedStore({ [when]: () => retire(iris.id) });
      const { clock, seed } = phone.app;

      const sent = await send(sameBrowser(phone, { store: hooked.store, clock, seed }), 57);

      const code = sent.status === 200 ? 'ok' : ((await told(sent)) as { code?: unknown }).code;
      expect(['ok', 'unauthenticated']).toContain(code);
      expect((await phone.get(WHILE_AWAY)).status).toBe(401);
      expect(await marks()).toEqual(
        code === 'ok' ? [{ member_id: iris.id, last_seen_seq: 57 }] : [],
      );
    },
  );
});
