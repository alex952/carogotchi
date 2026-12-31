/** The eggs that are won: which Species comes out, and what granting one saves (AD-73, AD-78). */

import { species } from '@caromagotchi/content/data';
import type { Granted } from '@caromagotchi/contracts/items';
import { pick, type Weighted } from '@caromagotchi/rules/pick';
import type { NewFact, Statement, Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { newFact } from '../activity/facts';
import { eggGrantKey, grantEgg, grantedKeys, type OwnEggReason } from '../grants/grants';

/** Those that an egg can bring, in the order of the catalogue. */
const DRAW: readonly Weighted<string>[] = species.flatMap((one) =>
  one.origin === 'normal' && !one.retired ? [{ value: one.id, weight: one.drawWeight }] : [],
);

export interface EggGrantInput {
  /** The owner, who is also who acts. */
  readonly memberId: string;
  readonly familyId: string;
  /** The one that has been cared for or has grown. */
  readonly carogotchiId: string;
  readonly reason: OwnEggReason;
  /** The one that is left after the draws of the items: `seed` of `ItemGrants`. */
  readonly seed: number;
  /** That of the request: its Clan day is the one that counts. */
  readonly now: number;
  /** That of the facts of the command. */
  readonly occurredAt: number;
}

export interface EggGrants {
  /** The row of `grants`. */
  readonly statements: readonly Statement[];
  readonly facts: readonly NewFact[];
  readonly granted: readonly Granted[];
}

export const NO_EGG: EggGrants = { statements: [], facts: [], granted: [] };

/**
 * The egg that the Member wins now, or nothing if its key was already granted. If another command
 * grants it before the batch, the unique key refuses the batch and the attempt starts again.
 */
export async function dueEggGrant(store: Store, input: EggGrantInput): Promise<EggGrants> {
  const { memberId, familyId, carogotchiId, reason, seed, now, occurredAt } = input;
  const key = eggGrantKey(reason, { memberId, carogotchiId, clanDay: clanDay(now) });
  if ((await grantedKeys(store, [key])).has(key)) return NO_EGG;

  const grantId = crypto.randomUUID();
  const speciesId = pick(DRAW, seed);
  const member = { memberId, familyId };
  return {
    statements: [grantEgg({ id: grantId, key, memberId, speciesId, reason, now })],
    facts: [
      newFact({
        type: 'egg.granted',
        payload: { speciesId, reason },
        actor: member,
        owner: member,
        carogotchiId: null,
        origin: 'normal',
        occurredAt,
        recordedAt: now,
      }),
    ],
    granted: [{ kind: 'egg', grantId, speciesId, reason }],
  };
}

/**
 * The Species that the Member has in any form: hatched, at home or resting; an egg that has not hatched;
 * or one that waits to be brought home (D-E07-06). One query for all of them, so that an egg that is
 * being brought home meanwhile is always seen on one side or the other.
 */
export async function speciesHeld(store: Store, memberId: string): Promise<ReadonlySet<string>> {
  const found = await store.query<{ species_id: string }>(
    `SELECT species_id FROM carogotchis WHERE member_id = ?
     UNION
     SELECT content_id FROM grants WHERE member_id = ? AND kind = 'egg' AND status = 'pending'`,
    [memberId, memberId],
  );
  return new Set(found.map(({ species_id: speciesId }) => speciesId));
}
