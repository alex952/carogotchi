/** How much of each limit of the day is spent, as the answers of `social` say it, and the next use. */
import { limits } from '@caromagotchi/content/data';
import type { Interactions } from '@caromagotchi/contracts/interactions';
import type { Batch } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { ApiError } from '../api-error';
import { type People, type Services, save } from '../care/command-parts';
import type { CarogotchiForVisit } from '../care/queries';
import { consumeDaily, dailyUsage, type Use } from '../usage/daily-usage';

/** The limits are of whoever looks, and what the Carogotchi admits says nothing of them. */
export const interactionsOf = (
  { help, gift, emote, date }: Awaited<ReturnType<typeof dailyUsage>>,
  kinds: CarogotchiForVisit['helps'],
): Interactions => ({
  help: { used: help, max: limits.help, kinds },
  gift: { used: gift, max: limits.gift },
  emote: { used: emote, max: limits.emote },
  date: { used: date, max: limits.date },
});

/**
 * One more of that type today, for the batch that saves it, and the uses with it counted. It is the
 * last check of a command: a refusal for any other reason goes before the limit (AD-94).
 */
export async function nextUse(
  { store, now }: Services,
  memberId: string,
  type: keyof Interactions,
) {
  const day = clanDay(now);
  const used = await dailyUsage(store, memberId, day);
  if (used[type] >= limits[type]) throw new ApiError('daily_limit_reached');
  return {
    use: consumeDaily(memberId, type, day, limits[type]),
    used: { ...used, [type]: used[type] + 1 },
  };
}

/** `save` for what a Member does with the Carogotchi of another, whose owner is still active. */
export const saveInteraction = (
  services: Services,
  { actor, owner }: People,
  use: Use,
  body: object,
  batch: Batch,
): Promise<void> =>
  save(services, actor, use, 200, body, {
    ...batch,
    guards: [{ name: 'memberActive', memberId: owner.memberId }, ...batch.guards],
  });
