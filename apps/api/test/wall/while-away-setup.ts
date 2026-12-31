/** What the tests of «Mientras no estabas» share. Its seeds and reads are in `../support/wall`. */
import type { ActivityType } from '@caromagotchi/contracts/activity';
import type { WhileAwayCounts, WhileAwayResponse } from '@caromagotchi/contracts/wall';
import { setUp } from '../collection/setup';
import { seedBaby } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { rows } from '../support/inspect';
import { MINUTE } from '../support/metrics';
import { clanDay } from '../support/seams';
import { seedMember } from '../support/seed';
import { personOf } from '../support/social';
import { seedWallFact, type WallFactSeed } from '../support/wall';

export const NOW = TEST_NOW;

/** `counts` with those and 0 in the others. */
export const countsOf = (some: Partial<WhileAwayCounts> = {}): WhileAwayCounts => ({
  visit: 0,
  help: 0,
  gift: 0,
  date: 0,
  emote: 0,
  ...some,
});

/** A whole row of `people`. */
export const rowOf = (
  member: Parameters<typeof personOf>[0],
  counts: Partial<WhileAwayCounts>,
  { replyTo = null, at = NOW }: { replyTo?: { id: string } | null; at?: number } = {},
) => ({
  member: personOf(member),
  counts: countsOf(counts),
  clanDay: clanDay(at),
  replyTo: replyTo?.id ?? null,
});

export const namesIn = ({ people }: WhileAwayResponse) =>
  people.map(({ member }) => member.displayName);

/** The `seq` of the last fact, whosever it is; 0 without any. */
export const lastSeqNow = async () =>
  Math.max(0, ...(await rows('activity')).map(({ seq }) => Number(seq)));

/**
 * Iris (`other`) returns: Brisa is hers. Noa (`kid`), who has Musgo, and Gil (`tutor`), who has nobody,
 * are of the other Family.
 */
export async function returning() {
  const context = await setUp();
  const { other: iris, kid: noa, tutor: gil } = context.world;
  const created_at = NOW - MINUTE;
  const brisa = await seedBaby(iris.id, { name: 'Brisa', created_at });
  const musgo = await seedBaby(noa.id, { name: 'Musgo', created_at });

  /** Somebody does that to Brisa, unless `changes` says to whom. */
  const did = (
    actor: NonNullable<WallFactSeed['actor']>,
    type: ActivityType,
    changes: WallFactSeed = {},
  ) => seedWallFact(type, { actor, owner: iris, pet: brisa, ...changes });

  /** Noa takes Musgo to a date with Brisa. */
  const dateOf = (level: number, changes: WallFactSeed = {}) =>
    did(noa, 'interaction.date', { other: musgo, payload: { points: 20, level }, ...changes });

  return {
    ...context,
    iris,
    noa,
    gil,
    brisa,
    musgo,
    did,
    dateOf,
    /** What Noa does with her own, which nobody is told of, until the last `seq` is that one. */
    async fillTo(seq: number) {
      for (let last = await lastSeqNow(); last < seq; last += 1) {
        await seedWallFact('care.performed', { actor: noa, pet: musgo });
      }
    },
    /** That many people more of the Family of Noa, without any Carogotchi. */
    async crowd(size: number) {
      const people = [];
      for (let index = 0; index < size; index += 1) {
        people.push(await seedMember(noa.family_id, { name: `Invitado ${index}` }));
      }
      return people;
    },
    phone: await context.phoneOf('other'),
  };
}
