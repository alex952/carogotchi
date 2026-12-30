/** A help: what a Member does for the Carogotchi of another, three times a day (AD-91 to AD-94). */
import type { HelpRequest, HelpResponse } from '@caromagotchi/contracts/interactions';
import { newFact } from '../activity/facts';
import {
  type JudgedCarogotchi,
  type People,
  refused,
  requireProfile,
  type Services,
} from '../care/command-parts';
import { planRelativeCare } from '../care/relative';
import { interactionsOf, nextUse, saveInteraction } from './interactions';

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
  const { actor } = people;
  requireProfile(actor, memberId);

  const plan = await planRelativeCare(services, judged, people, { help: kind });
  if (!plan.ok) throw refused(plan.reason);

  const { use, used } = await nextUse(services, actor.memberId, 'help');
  const body = {
    serverNow: services.now,
    carogotchi: plan.carogotchi,
    transitions: [...plan.transitions],
    interactions: interactionsOf(used, plan.helps),
  };
  await saveInteraction(services, people, use, body, {
    guards: [plan.guard],
    statements: plan.statements,
    facts: [
      ...plan.pendingFacts,
      newFact({ ...plan.fact, type: 'interaction.help', payload: { kind } }),
      ...plan.ownFacts,
    ],
  });
  return body;
}
