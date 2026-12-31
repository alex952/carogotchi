/**
 * An egg of friendship once it has been granted: it waits, comes home and hatches as those of E05 (R229
 * and R230 of CONTRACTS-7.2.md).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, MINUTE, NOW } from '../collection/setup';
import { adopted, listed, stored, success } from '../support/adoption';
import { mineOf } from '../support/carodex';
import {
  claimEgg,
  facts,
  hatch,
  seedAdult,
  seedBaby,
  seedPendingEgg,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import {
  dated,
  expectRefusedAs,
  friendshipEggs,
  friendshipEggsOf,
  friendships,
  NOT_FOUND,
  neighbours,
  ROOMY,
  seedFriendship,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rowById, update } from '../support/inspect';
import { clanOf, during, phoneAt, readWeek } from '../support/metrics';
import { factsOfType, pageOf } from '../support/social';

beforeEach(resetDatabase);

const WHO = ['kid', 'other'] as const;

/** The kid has had the date that gave both eggs. */
async function granted() {
  const context = await neighbours();
  const { world, mine, pet, phone } = context;
  const row = await seedFriendship(mine, pet, 19);
  const answer = await dated(await sendDate(phone, pet.id, mine.id));
  const eggOf = async (who: (typeof WHO)[number]) => {
    const [egg] = await friendshipEggsOf(world[who].id);
    if (!egg) throw new Error(`the ${who} has no egg of friendship`);
    return { id: String(egg.id), speciesId: String(egg.content_id) };
  };
  return {
    ...context,
    row,
    answer,
    eggs: { kid: await eggOf('kid'), other: await eggOf('other') },
  };
}

describe('while it waits (R229)', () => {
  it('E07-REQ-42: it is in `pendingEggs` of each owner, with its reason, by age among the rest', async () => {
    const context = await neighbours();
    const { world, mine, pet, phone, phoneOf } = context;
    await seedFriendship(mine, pet, 19);
    const around: Record<string, readonly [string, string]> = {};
    for (const who of WHO) {
      const { id } = world[who];
      around[who] = [
        (await seedPendingEgg(id, { created_at: NOW - DAY })).id,
        (await seedPendingEgg(id, { created_at: NOW + MINUTE, reason: 'evolve' })).id,
      ];
    }

    await dated(await sendDate(phone, pet.id, mine.id));

    for (const who of WHO) {
      const [egg] = await friendshipEggsOf(world[who].id);
      const { pendingEggs } = await listed(await phoneOf(who));
      expect(pendingEggs.map(({ grantId }) => grantId)).toEqual([
        around[who]?.[0],
        egg?.id,
        around[who]?.[1],
      ]);
      expect(pendingEggs[1]).toStrictEqual({
        grantId: egg?.id,
        speciesId: egg?.content_id,
        reason: 'friendship',
      });
    }
    // Nobody else has it, nor sees it.
    for (const who of ['tutor', 'otherTutor'] as const) {
      expect((await listed(await phoneOf(who))).pendingEggs).toEqual([]);
    }
  });

  it('E07-REQ-38, E07-REQ-42: weeks later it is still there, and each one brings theirs and not that of the other', async () => {
    const { world, clock, phoneOf, eggs } = await granted();
    clock.advance(60 * DAY);

    for (const [who, whose] of [
      ['kid', 'other'],
      ['other', 'kid'],
    ] as const) {
      const phone = await phoneOf(who);
      await expectRefusedAs(() => claimEgg(phone, eggs[whose].id), NOT_FOUND, who);
    }
    for (const who of WHO) {
      const phone = await phoneOf(who);
      const { carogotchi } = await adopted(await claimEgg(phone, eggs[who].id));

      expect(carogotchi).toMatchObject({ stage: 'egg', speciesId: eggs[who].speciesId });
      expect(await stored(carogotchi.id)).toMatchObject({
        member_id: world[who].id,
        species_id: eggs[who].speciesId,
        warmth: 0,
      });
      expect(await rowById('grants', eggs[who].id)).toMatchObject({
        status: 'delivered',
        carogotchi_id: carogotchi.id,
        delivered_at: NOW + 60 * DAY,
      });
      expect((await listed(phone)).pendingEggs).toEqual([]);
      await expectRefusedAs(() => claimEgg(phone, eggs[who].id), stateChanged('already_claimed'));
    }
  });
});

describe('it hatches (R229)', () => {
  it('E07-REQ-42, E07-REQ-45: after five touches, four hours apart, with its origin, and it is in the Carodex', async () => {
    const { world, clock, phoneOf, eggs } = await granted();
    const pets: Record<string, string> = {};
    for (const who of WHO) {
      expect(
        (await mineOf(await phoneOf(who))).discovered.map((one) => one.speciesId),
      ).not.toContain(eggs[who].speciesId);
      const claimed = await adopted(await claimEgg(await phoneOf(who), eggs[who].id));
      pets[who] = claimed.carogotchi.id;
    }
    const each = async (
      act: (phone: Awaited<ReturnType<typeof phoneOf>>, id: string) => unknown,
    ) => {
      for (const who of WHO) await act(await phoneOf(who), String(pets[who]));
    };

    for (let touch = 1; touch <= 5; touch += 1) {
      await each(async (phone, id) => success(await takeCare(phone, id, 'warm')));
      if (touch === 5) break;
      clock.advance(240 * MINUTE - 1);
      await each(async (phone, id) =>
        expectRefusedAs(() => takeCare(phone, id, 'warm'), stateChanged('cooling')),
      );
      clock.advance(1);
    }
    await each(async (phone, id) => {
      const { body } = await success(await hatch(phone, id, 'Zarza'));
      expect(body).toMatchObject({ carogotchi: { stage: 'baby' }, newSpecies: true });
    });

    expect(await factsOfType('carogotchi.hatched')).toMatchObject(
      WHO.map((who) => ({
        actor_member_id: world[who].id,
        owner_member_id: world[who].id,
        carogotchi_id: pets[who],
        origin: 'friendship',
        payload: { speciesId: eggs[who].speciesId },
      })),
    );
    for (const who of WHO) {
      expect((await mineOf(await phoneOf(who))).discovered).toContainEqual(
        expect.objectContaining({ speciesId: eggs[who].speciesId, owned: 1 }),
      );
    }
  });

  it('E07-REQ-45: `okr4.friendshipEggsHatched` counts both, in the week in which they hatch', async () => {
    const world = await clanOf(1, 1);
    const [one, other] = world.members;
    if (!one || !other) throw new Error('two Members are needed');
    const at = during(2, 1);
    const seed = { ...ROOMY, last_updated_at: at };
    const [mine, pet] = [await seedBaby(one.id, seed), await seedBaby(other.id, seed)];
    await seedFriendship(mine, pet, 19);
    await dated(await sendDate(await phoneAt(at, one, world.codeId), pet.id, mine.id));
    expect((await readWeek(world, 2)).okr4, 'an egg that waits').toEqual({
      friendshipEggsHatched: 0,
    });

    for (const [member, week] of [
      [one, 2],
      [other, 3],
    ] as const) {
      const phone = await phoneAt(during(week, 3), member, world.codeId);
      const [egg] = await friendshipEggsOf(member.id);
      const { carogotchi } = await adopted(await claimEgg(phone, String(egg?.id)));
      await update('carogotchis', carogotchi.id, { warmth: 5 });
      await success(await hatch(phone, carogotchi.id));
    }

    expect((await readWeek(world, 2)).okr4).toEqual({ friendshipEggsHatched: 1 });
    expect((await readWeek(world, 3)).okr4).toEqual({ friendshipEggsHatched: 2 });
  });
});

describe('resting and retiring (R230)', () => {
  it('E07-REQ-38: one of the pair goes to rest: neither the pair nor the eggs change', async () => {
    const context = await neighbours({ stage: 'adult' });
    const { world, mine, pet, phone } = context;
    await seedAdult(world.kid.id);
    await seedFriendship(mine, pet, 19);
    await dated(await sendDate(phone, pet.id, mine.id));
    const [pairs, eggs] = [await friendships(), await friendshipEggs()];
    expect(eggs).toHaveLength(2);

    await success(await sendToRest(phone, mine.id));

    expect([await friendships(), await friendshipEggs()]).toEqual([pairs, eggs]);
    expect(
      (await pageOf(phone, pet.id)).friendships.map((one) => one.myCarogotchiId),
    ).not.toContain(mine.id);
  });

  it('E07-REQ-38, E07-REQ-42: a retired owner finds theirs on coming back, and so does the pair', async () => {
    const { clock, phoneOf, retire, comeBack, eggs, mine } = await granted();
    const [pairs, waiting] = [await friendships(), await friendshipEggs()];
    await retire();
    clock.advance(10 * DAY);
    expect([await friendships(), await friendshipEggs()]).toEqual([pairs, waiting]);
    // The other one goes on with theirs meanwhile.
    await adopted(await claimEgg(await phoneOf('other'), eggs.other.id));

    const back = await comeBack();

    expect((await listed(back)).pendingEggs).toStrictEqual([
      { grantId: eggs.kid.id, speciesId: eggs.kid.speciesId, reason: 'friendship' },
    ]);
    await adopted(await claimEgg(back, eggs.kid.id));
    const seen = await pageOf(await phoneOf('other'), mine.id);
    expect(seen.friendships[0]).toMatchObject({ points: 21, level: 5, nextEggAt: 50 });
    expect(
      (await facts()).filter((one) => (one as { type?: string }).type === 'egg.granted'),
    ).toHaveLength(2);
  });
});
