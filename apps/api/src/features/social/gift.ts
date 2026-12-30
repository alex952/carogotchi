/** A gift: what a Member gives of their own to the Carogotchi of another, once a day (AD-93). */
import type { GiftRequest, GiftResponse } from '@caromagotchi/contracts/interactions';
import type { ItemUse } from '@caromagotchi/rules/care';
import type { Guard } from '../../store/store';
import { newFact } from '../activity/facts';
import { ApiError } from '../api-error';
import {
  itemInUse,
  type JudgedCarogotchi,
  type People,
  refused,
  requireUnit,
  type Services,
  save,
} from '../care/command-parts';
import { lookAtRelative, planRelativeCare, type RelativeCare } from '../care/relative';
import { grantStatements, spend } from '../items/items';
import { interactionsOf, nextUse } from './interactions';

/**
 * In this order: whose screen it is, whether the item is in use, whether the Member has any left,
 * whether it fits the Carogotchi and whether the Member has any gift left today. A refusal saves
 * nothing, and spends neither the item nor the gift.
 */
export async function gift(
  services: Services,
  people: People,
  judged: JudgedCarogotchi,
  { memberId, itemId }: GiftRequest,
): Promise<GiftResponse> {
  const { actor, owner } = people;
  // As in `adopt`: another tab entered with another profile.
  if (memberId !== actor.memberId) throw new ApiError('forbidden');
  const item = itemInUse(itemId);
  await requireUnit(services, actor, itemId);

  const applied = item.kind !== 'toy';
  const effect = applied
    ? await actOnIt(services, people, judged, item)
    : await handOver(services, people, judged, itemId);
  const { use, used } = await nextUse(services, actor.memberId, 'gift');

  const body = {
    serverNow: services.now,
    carogotchi: effect.carogotchi,
    transitions: [...effect.transitions],
    interactions: interactionsOf(used, effect.helps),
    applied,
  };
  const spent = spend(actor.memberId, itemId);
  await save(services, actor, use, 200, body, {
    guards: [{ name: 'memberActive', memberId: owner.memberId }, ...effect.guards, spent.guard],
    statements: [spent.statement, ...effect.statements],
    facts: [
      ...effect.pendingFacts,
      newFact({ ...effect.fact, type: 'interaction.gift', payload: { itemId, applied } }),
      ...effect.ownFacts,
    ],
  });
  return body;
}

/** What a gift adds to its batch and to its answer, besides the unit that it spends. */
type Effect = Omit<Extract<RelativeCare, { ok: true }>, 'ok' | 'guard'> & {
  readonly guards: readonly Guard[];
};

/** Food and medicine act at once, and their owner gets no item (D-E06-04). */
async function actOnIt(
  services: Services,
  people: People,
  judged: JudgedCarogotchi,
  item: Exclude<ItemUse, { kind: 'toy' }>,
): Promise<Effect> {
  const plan = await planRelativeCare(services, judged, people, { item });
  if (!plan.ok) throw refused(plan.reason);
  return { ...plan, guards: [plan.guard] };
}

/**
 * A toy goes to the backpack of the owner. Nothing of the Carogotchi is saved, not even what time has
 * done, so nothing guards its version (D-E06-71).
 */
async function handOver(
  services: Services,
  people: People,
  judged: JudgedCarogotchi,
  itemId: string,
): Promise<Effect> {
  const look = await lookAtRelative(services, judged, people);
  if (look.carogotchi.stage === 'egg') throw refused('egg');
  return {
    ...look,
    guards: [],
    statements: grantStatements(people.owner.memberId, itemId),
    pendingFacts: [],
    ownFacts: [],
    transitions: [],
  };
}
