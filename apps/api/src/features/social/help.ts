/** A help: what a Member does for the Carogotchi of another, three times a day (AD-91 to AD-94). */
import { limits } from '@caromagotchi/content/data';
import type { HelpRequest, HelpResponse } from '@caromagotchi/contracts/interactions';
import { clanDay } from '../activity/clan-day';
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
import { consumeDaily, dailyUsage } from '../usage/daily-usage';
import { interactionsOf } from './interactions';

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
  const { store, now } = services;
  const { actor, owner } = people;
  // As in `adopt`: another tab entered with another profile.
  if (memberId !== actor.memberId) throw new ApiError('forbidden');

  const plan = await planRelativeCare(services, judged, people, { help: kind });
  if (!plan.ok) throw refused(plan.reason);

  const day = clanDay(now);
  const used = await dailyUsage(store, actor.memberId, day);
  if (used.help >= limits.help) throw new ApiError('daily_limit_reached');

  const body = {
    serverNow: now,
    carogotchi: plan.carogotchi,
    transitions: [...plan.transitions],
    interactions: interactionsOf({ ...used, help: used.help + 1 }, plan.helps),
  };
  const use = consumeDaily(actor.memberId, 'help', day, limits.help);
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
