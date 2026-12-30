/** How much of each limit of the day is spent, as the answers of `social` say it. */
import { limits } from '@caromagotchi/content/data';
import type { Interactions } from '@caromagotchi/contracts/interactions';
import type { CarogotchiForVisit } from '../care/queries';
import type { dailyUsage } from '../usage/daily-usage';

/** The limits are of whoever looks, and what the Carogotchi admits says nothing of them. */
export const interactionsOf = (
  { help, gift, emote }: Awaited<ReturnType<typeof dailyUsage>>,
  kinds: CarogotchiForVisit['helps'],
): Interactions => ({
  help: { used: help, max: limits.help, kinds },
  gift: { used: gift, max: limits.gift },
  emote: { used: emote, max: limits.emote },
});
