/** «At the same time as something else» of CONTRACTS-8.1.md (R284 to R288). */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { seedAdult, sendToRest, takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rows } from '../support/inspect';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { createD1Store, type Store, startOfClanDay } from '../support/seams';
import { helped, sendHelp } from '../support/social';
import { hookedStore } from '../support/store-hooks';
import { cursorAt, seedWallFact, wallOf } from '../support/wall';
import {
  entryWith,
  everyId,
  firstIds,
  idsOf,
  NOW,
  neighbours,
  SCOPES,
  SECOND,
  sickEntry,
  sickIdOf,
} from './setup';

beforeEach(resetDatabase);

/** The same phone, for which something happens right after the Carogotchis have been read. */
function during(phone: Browser, happens: () => Promise<unknown>) {
  let times = 0;
  const { store } = hookedStore({
    read: async () => {
      await happens();
      times += 1;
    },
  });
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), times: () => times };
}

/** The same, right after its query number `place` about the game, from 0, whichever it is. */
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

describe('within one read', () => {
  it.each(SCOPES)(
    'E08-REQ-11 (R284): %s: nor is it lost or repeated if it is saved between any two of its queries',
    async (scope) => {
      let queries = 1;
      for (let place = 0; place < queries; place += 1) {
        await resetDatabase();
        const { phoneOf, other, world } = await neighbours();
        const at = NOW - 5 * MINUTE;
        const sick = await seedNeglectedPet(other.id, at);
        const own = await phoneOf('other');
        const reader = afterQuery(await phoneOf('otherTutor'), place, async () =>
          success(await takeCare(own, sick.id, 'clean')),
        );

        const { entries } = await wallOf(reader.phone, { scope });

        queries = reader.asked();
        expect((await rows('activity')).map(({ id }) => id)).toContain(sickIdOf(sick, at));
        expect(entries, `after query ${place}`).toStrictEqual([sickEntry(sick, world.other, at)]);
      }
      expect(queries, 'control').toBeGreaterThan(2);
    },
  );

  it.each(SCOPES)(
    'E08-REQ-11 (R284): %s: a sickness that is saved after the Carogotchis are read is there once',
    async (scope) => {
      const { phoneOf, other, world } = await neighbours();
      const at = NOW - 5 * MINUTE;
      const sick = await seedNeglectedPet(other.id, at);
      const own = await phoneOf('other');
      const reader = during(await phoneOf('otherTutor'), async () =>
        success(await takeCare(own, sick.id, 'clean')),
      );

      const { entries } = await wallOf(reader.phone, { scope });

      expect(reader.times()).toBe(1);
      expect((await rows('activity')).map(({ id }) => id)).toContain(sickIdOf(sick, at));
      expect(entries).toStrictEqual([sickEntry(sick, world.other, at)]);
      expect((await wallOf(reader.phone, { scope })).entries).toStrictEqual(entries);
    },
  );

  it('E08-REQ-11 (R284): so it is in the middle of a page', async () => {
    const { phoneOf, other, seedVisits } = await neighbours();
    const seeded = (await seedVisits(25)).map(({ id }) => id);
    const at = NOW - 9.5 * SECOND;
    const sick = await seedNeglectedPet(other.id, at);
    const own = await phoneOf('other');
    const reader = during(await phoneOf('otherTutor'), async () =>
      success(await takeCare(own, sick.id, 'clean')),
    );

    const first = await wallOf(reader.phone, { scope: 'family' });

    expect(idsOf(first.entries)).toEqual([
      ...seeded.slice(0, 10),
      sickIdOf(sick, at),
      ...seeded.slice(10, 19),
    ]);
  });

  it('E08-REQ-11: healed meanwhile, it is as before or as after, and the next read has none', async () => {
    const { phoneOf, other } = await neighbours();
    const at = NOW - 5 * MINUTE;
    const sick = await seedNeglectedPet(other.id, at);
    const own = await phoneOf('other');
    const reader = during(await phoneOf('kid'), async () =>
      success(await takeCare(own, sick.id, 'heal')),
    );

    const { entries } = await wallOf(reader.phone, { scope: 'clan' });

    expect([[], [sickIdOf(sick, at)]]).toContainEqual(idsOf(entries));
    expect(await firstIds(reader.phone)).toEqual([]);
  });

  it.each(['retired', 'resting'] as const)(
    'E08-REQ-28 (R287): %s meanwhile: before or after, and in the next read not visitable',
    async (how) => {
      const { phoneOf, kid, other, world, retire } = await neighbours();
      await seedAdult(other.id);
      const pet = await seedAdult(other.id, { name: 'Junco' });
      const { id } = await seedWallFact('visit.made', { actor: kid, owner: other, pet });
      const own = await phoneOf('other');
      const reader = during(await phoneOf('kid'), async () =>
        how === 'retired' ? retire(world.other.id) : success(await sendToRest(own, pet.id)),
      );

      const { entries } = await wallOf(reader.phone, { scope: 'clan' });

      expect(reader.times()).toBe(1);
      expect(entries).toMatchObject([{ id, carogotchi: { name: 'Junco' } }]);
      expect(await entryWith(reader.phone, id)).toStrictEqual({ ...entries[0], visitable: false });
    },
  );
});

describe('between two pages', () => {
  /** 25 visits and a sickness after `before` of them: that is its place, from 0. */
  async function twoPages(before: number) {
    const context = await neighbours();
    const seeded = (await context.seedVisits(25)).map(({ id }) => id);
    const at = NOW - (before - 0.5) * SECOND;
    const sick = await seedNeglectedPet(context.other.id, at);
    const id = sickIdOf(sick, at);
    return {
      ...context,
      sick,
      id,
      all: [...seeded.slice(0, before), id, ...seeded.slice(before)],
      reader: await context.phoneOf('otherTutor'),
      own: await context.phoneOf('other'),
    };
  }

  it.each([
    ['on the first page', 5],
    ['the last one of the first page', 19],
    ['the first one of the second page', 20],
    ['on the second page', 22],
  ])(
    'E08-REQ-11 (R285): %s, a sickness that is saved is neither repeated nor lost',
    async (_, place) => {
      const { reader, own, sick, id, all } = await twoPages(place);
      for (const scope of SCOPES) {
        const first = await wallOf(reader, { scope });
        expect(idsOf(first.entries)).toEqual(all.slice(0, 20));
        if (scope === 'family') await success(await takeCare(own, sick.id, 'clean'));

        const second = await wallOf(reader, { scope, cursor: first.nextCursor as string });

        expect((await rows('activity')).map((row) => row.id)).toContain(id);
        expect([...idsOf(first.entries), ...idsOf(second.entries)]).toEqual(all);
        expect(second.nextCursor).toBeNull();
      }
    },
  );

  it.each([
    ['on the first page', 5],
    ['the cursor', 19],
    ['on the second page', 22],
  ])('E08-REQ-10 (R286): %s, one that is healed goes and nothing else moves', async (_, place) => {
    for (const scope of SCOPES) {
      await resetDatabase();
      const { reader, phoneOf, sick, id, all } = await twoPages(place);
      const first = await wallOf(reader, { scope });
      expect(first.nextCursor).toBe(await cursorAt(all[19] as string));
      const phone = await phoneOf('kid');
      for (const kind of ['feed', 'clean', 'cheer'] as const) {
        await helped(await sendHelp(phone, sick.id, kind));
      }

      const second = await wallOf(reader, { scope, cursor: first.nextCursor as string });

      expect(idsOf(second.entries)).toEqual(all.slice(20).filter((one) => one !== id));
      expect(second.nextCursor).toBeNull();
      expect(await everyId(reader, scope)).not.toContain(id);
    }
  });

  it('E08-REQ-28 (R288): the day changes, and the second one counts its 30 days from its own', async () => {
    const { clock, phoneOf, seedVisits } = await neighbours();
    const oldest = startOfClanDay('2025-12-17');
    const kept = await seedVisits(22, NOW);
    await seedVisits(3, oldest + 5 * SECOND);
    const next = await seedVisits(1, startOfClanDay('2025-12-18'));
    const phone = await phoneOf('kid');

    for (const scope of SCOPES) {
      clock.advance(NOW - clock.now());
      const first = await wallOf(phone, { scope });
      const cursor = first.nextCursor as string;
      expect(first.today).toBe('2026-01-15');
      expect((await wallOf(phone, { scope, cursor })).entries).toHaveLength(6);

      clock.advance(startOfClanDay('2026-01-16') - NOW);
      const second = await wallOf(phone, { scope, cursor });

      expect(second.today).toBe('2026-01-16');
      expect(idsOf(second.entries)).toEqual([kept[20]?.id, kept[21]?.id, next[0]?.id]);
    }
  });
});
