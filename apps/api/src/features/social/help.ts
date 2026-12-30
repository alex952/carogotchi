/** A help: what a Member does for the Carogotchi of another, three times a day (AD-91 to AD-94). */
import type { HelpRequest, HelpResponse } from '@caromagotchi/contracts/interactions';
import { newFact } from '../activity/facts';
import { ApiError } from '../api-error';
import {
  type JudgedCarogotchi,
  type People,
  refused,
  type Services,
  save,
} from '../care/command-parts';
import { planRelativeCare } from '../care/relative';
import { interactionsOf, nextUse } from './interactions';

/**
 * In this order: whose screen it is, whether the rules accept it and whether the Member has any help
 * left today. A refusal saves nothing.
 */
export async function help(
  services: Services,
  people: People,
  judged: JudgedCarogotchi,
  { memberId, kind }: HelpRequest,
): Promise<HelpResponse> {
  const { actor, owner } = people;
  // As in `adopt`: another tab entered with another profile.
  if (memberId !== actor.memberId) throw new ApiError('forbidden');

  const plan = await planRelativeCare(services, judged, people, { help: kind });
  if (!plan.ok) throw refused(plan.reason);

  const { use, used } = await nextUse(services, actor.memberId, 'help');
  const body = {
    serverNow: services.now,
    carogotchi: plan.carogotchi,
    transitions: [...plan.transitions],
    interactions: interactionsOf(used, plan.helps),
  };
  await save(services, actor, use, 200, body, {
    guards: [{ name: 'memberActive', memberId: owner.memberId }, plan.guard],
    statements: plan.statements,
    facts: [
      ...plan.pendingFacts,
      newFact({ ...plan.fact, type: 'interaction.help', payload: { kind } }),
      ...plan.ownFacts,
    ],
  });
  return body;
}
