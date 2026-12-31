/** A date: one of a Member with that of another, once a day. Only this file writes `friendships` (AD-100). */
import { friendship as rules } from '@caromagotchi/content/data';
import type { DateResponse } from '@caromagotchi/contracts/interactions';
import { milestonesReached } from '@caromagotchi/rules/friendship';
import type { Guard, Statement, Store } from '../../store/store';
import { newFact } from '../activity/facts';
import {
  type DrawingServices,
  type JudgedCarogotchi,
  type People,
  refused,
} from '../care/command-parts';
import { planDateCare } from '../care/date';
import { interactionsOf, nextUse, saveInteraction } from '../social/interactions';
import { type MilestoneEggs, milestoneEggs } from './eggs';
import { summaryOf } from './queries';

/** The two of a date, as they were judged. */
export interface Pair {
  /** Of whoever visits. */
  readonly own: JudgedCarogotchi;
  readonly visited: JudgedCarogotchi;
}

/**
 * Whose screen it is and whose `own` is have been checked. In this order: whether `own` can go, whether
 * the one that is visited can, and whether the Member has any date left today. A refusal saves nothing.
 */
export async function date(
  services: DrawingServices,
  people: People,
  { own, visited }: Pair,
): Promise<DateResponse> {
  const { store, now, seed } = services;
  const { actor, owner } = people;
  const plan = await planDateCare(services, own, visited, people);
  if (!plan.ok) throw refused(plan.reason);
  const { use, used } = await nextUse(services, actor.memberId, 'date');

  const crossFamily = actor.familyId !== owner.familyId;
  const pair = inOrder(own.id, visited.id);
  const before = await findFriendship(store, pair);
  const pointsBefore = before?.points ?? 0;
  const after = summaryOf(pointsBefore + plan.points, crossFamily);
  const { level, points } = after;
  const leveledUp = level > summaryOf(pointsBefore, crossFamily).level;

  // Generated here and not with its row: it is in the key of the eggs.
  const friendshipId = before?.id ?? crypto.randomUUID();
  const milestonesBefore = before?.milestonesGranted ?? 0;
  // One for each date: whatever else is overdue comes with the next ones (D-E07-10).
  const isEggDue = crossFamily && milestonesReached(points, rules) > milestonesBefore;
  const milestones = isEggDue ? milestonesBefore + 1 : milestonesBefore;
  const eggs = isEggDue
    ? await milestoneEggs(store, {
        friendshipId,
        number: milestones,
        actor: { member: actor, carogotchiId: own.id },
        other: { member: owner, carogotchiId: visited.id },
        seed,
        now,
        occurredAt: plan.fact.occurredAt,
      })
    : NO_EGGS;

  const progress = { points, level, milestones };
  const body = {
    serverNow: now,
    carogotchi: plan.carogotchi,
    own: plan.own,
    friendship: { ...after, crossFamily, leveledUp },
    granted: eggs.granted,
    interactions: interactionsOf(used, plan.helps),
  };
  const fact = { ...plan.fact, otherCarogotchiId: own.id };
  await saveInteraction(services, people, use, body, {
    guards: [...plan.guards, ...(before ? [versionOf(before)] : [])],
    statements: [
      ...plan.statements,
      before
        ? updateFriendship(before.id, progress, now)
        : insertFriendship(friendshipId, pair, progress, crossFamily, now),
      ...eggs.statements,
    ],
    facts: [
      ...plan.pendingFacts,
      newFact({ ...fact, type: 'interaction.date', payload: { points, level } }),
      ...(leveledUp ? [newFact({ ...fact, type: 'friendship.level_up', payload: { level } })] : []),
      ...eggs.facts,
    ],
  });
  return body;
}

const NO_EGGS: MilestoneEggs = { statements: [], facts: [], granted: [] };

/** The lower id goes first, whoever visits whom. */
type OrderedIds = readonly [a: string, b: string];

const inOrder = (one: string, other: string): OrderedIds =>
  one < other ? [one, other] : [other, one];

interface Friendship {
  readonly id: string;
  readonly points: number;
  readonly milestonesGranted: number;
  readonly version: number;
}

async function findFriendship(store: Store, pair: OrderedIds): Promise<Friendship | undefined> {
  const [found] = await store.query<Friendship>(
    `SELECT id, points, milestones_granted AS "milestonesGranted", version FROM friendships
     WHERE carogotchi_a_id = ? AND carogotchi_b_id = ?`,
    pair,
  );
  return found;
}

const versionOf = ({ id, version }: Friendship): Guard => ({
  name: 'versionIs',
  table: 'friendships',
  id,
  version,
});

interface Progress {
  readonly points: number;
  readonly level: number;
  /** How many times the pair has been given its eggs. */
  readonly milestones: number;
}

/**
 * Without `ON CONFLICT`: if the other owner has just had the first date of the pair, the unique key
 * makes the attempt start again and count their points (E07-REQ-23).
 */
const insertFriendship = (
  id: string,
  [a, b]: OrderedIds,
  { points, level, milestones }: Progress,
  crossFamily: boolean,
  now: number,
): Statement => ({
  sql: `INSERT INTO friendships (id, carogotchi_a_id, carogotchi_b_id, cross_family, points, level,
          milestones_granted, created_at, last_date_at, version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  params: [id, a, b, crossFamily ? 1 : 0, points, level, milestones, now, now],
});

/** Its batch guards the `version` that was read. */
const updateFriendship = (
  id: string,
  { points, level, milestones }: Progress,
  now: number,
): Statement => ({
  sql: `UPDATE friendships
        SET points = ?, level = ?, milestones_granted = ?, last_date_at = ?, version = friendships.version + 1
        WHERE id = ?`,
  params: [points, level, milestones, now, id],
});
