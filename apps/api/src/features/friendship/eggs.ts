/** The eggs that a pair of two Families wins with its dates (AD-103, AD-104). */
import { species } from '@caromagotchi/content/data';
import type { DateResponse } from '@caromagotchi/contracts/interactions';
import { nextSeed, pick } from '@caromagotchi/rules/pick';
import type { NewFact, Statement, Store } from '../../store/store';
import { newFact } from '../activity/facts';
import type { Owner } from '../care/transition-facts';
import { speciesHeld } from '../collection/eggs';
import { friendshipEggKey, grantEgg } from '../grants/grants';

/** Those that only a friendship brings, in the order of the catalogue. */
const FRIENDSHIP_SPECIES: readonly string[] = species.flatMap(({ id, origin, retired }) =>
  origin === 'friendship' && !retired ? [id] : [],
);

/** One of the two owners of a pair, with theirs. */
export interface OwnerOfPair {
  readonly member: Owner;
  readonly carogotchiId: string;
}

export interface Milestone {
  readonly friendshipId: string;
  /** 1 for the first one of the pair. */
  readonly number: number;
  /** Who had the date: their egg goes first in everything, the seed included. */
  readonly actor: OwnerOfPair;
  readonly other: OwnerOfPair;
  /** That of the request. */
  readonly seed: number;
  readonly now: number;
  /** That of the other facts of the date. */
  readonly occurredAt: number;
}

export interface MilestoneEggs {
  /** Both rows of `grants`, that of `actor` first, and both facts in the same order. */
  readonly statements: readonly Statement[];
  readonly facts: readonly NewFact[];
  /** Only that of `actor`: they are not told of the other one. */
  readonly granted: DateResponse['granted'];
}

/** An egg that waits for each of the two owners, whether or not there is room at home. */
export async function milestoneEggs(store: Store, milestone: Milestone): Promise<MilestoneEggs> {
  const { actor, other, seed } = milestone;
  const [heldByActor, heldByOther] = await Promise.all([
    speciesHeld(store, actor.member.memberId),
    speciesHeld(store, other.member.memberId),
  ]);
  const ofActor = eggOf(milestone, actor, other, drawSpecies(heldByActor, seed));
  const ofOther = eggOf(milestone, other, actor, drawSpecies(heldByOther, nextSeed(seed)));
  return {
    statements: [ofActor.statement, ofOther.statement],
    facts: [ofActor.fact, ofOther.fact],
    granted: [ofActor.granted],
  };
}

/** One that they do not have yet or, if they have them all, any (D-E07-06). */
function drawSpecies(held: ReadonlySet<string>, seed: number): string {
  const missing = FRIENDSHIP_SPECIES.filter((id) => !held.has(id));
  const drawn = missing.length > 0 ? missing : FRIENDSHIP_SPECIES;
  return pick(
    drawn.map((value) => ({ value, weight: 1 })),
    seed,
  );
}

/** That of `owner`. The author of its fact is their `friend`, whoever had the date (AD-105). */
function eggOf(
  { friendshipId, number, now, occurredAt }: Milestone,
  owner: OwnerOfPair,
  friend: OwnerOfPair,
  speciesId: string,
) {
  const grantId = crypto.randomUUID();
  const { memberId } = owner.member;
  const reason = 'friendship';
  return {
    statement: grantEgg({
      id: grantId,
      key: friendshipEggKey(friendshipId, number, memberId),
      memberId,
      speciesId,
      reason,
      now,
    }),
    fact: newFact({
      type: 'egg.granted',
      payload: {
        speciesId,
        reason,
        friendshipId,
        milestone: number,
        ownCarogotchiId: owner.carogotchiId,
        otherCarogotchiId: friend.carogotchiId,
      },
      actor: friend.member,
      owner: owner.member,
      carogotchiId: null,
      origin: 'friendship',
      occurredAt,
      recordedAt: now,
    }),
    granted: { kind: 'egg', grantId, speciesId, reason },
  } as const;
}
