import { care } from '@caromagotchi/content/data';
import type { Guard, SocialUse, Statement, Store, UsageType } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { ApiError } from '../api-error';

/** One more use, for the batch that saves it: both go in it. */
export interface Use {
  readonly guard: Guard;
  readonly statement: Statement;
}

/**
 * One more game command of the Member on the Clan day of `now`, for the batch that saves it. It is
 * the last check of a command: only what the rules accept counts (E02-REQ-137). The guard repeats
 * it inside the batch.
 */
export async function useCommand(store: Store, memberId: string, now: number): Promise<Use> {
  const day = clanDay(now);
  const [used] = await store.query<{ count: number }>(
    `SELECT count FROM daily_usage
     WHERE member_id = ? AND usage_type = 'command' AND clan_day = ?`,
    [memberId, day],
  );
  const max = care.dailyCommandMax;
  if (used && used.count >= max) throw new ApiError('daily_limit_reached');
  return oneMore(memberId, 'command', day, max);
}

/** What the Member has used of each limit of `social` on that Clan day; without a row, 0. One query. */
export async function dailyUsage(
  store: Store,
  memberId: string,
  clanDay: string,
): Promise<Readonly<Record<SocialUse, number>>> {
  const rows = await store.query<{ usage_type: SocialUse; count: number }>(
    `SELECT usage_type, count FROM daily_usage
     WHERE member_id = ? AND usage_type IN ('help', 'gift', 'emote', 'visit', 'date') AND clan_day = ?`,
    [memberId, clanDay],
  );
  const used = { help: 0, gift: 0, emote: 0, visit: 0, date: 0 };
  for (const { usage_type, count } of rows) used[usage_type] = count;
  return used;
}

/**
 * One more use of that type, for the batch that saves it. It neither reads nor counts the commands of
 * `useCommand`, and does not look at how many there are: whoever calls it has read them (AD-94).
 */
export const consumeDaily = (
  memberId: string,
  usageType: SocialUse,
  clanDay: string,
  max: number,
): Use => oneMore(memberId, usageType, clanDay, max);

const oneMore = (memberId: string, usageType: UsageType, clanDay: string, max: number): Use => ({
  guard: { name: 'usageBelow', memberId, usageType, clanDay, max },
  statement: {
    sql: `INSERT INTO daily_usage (member_id, usage_type, clan_day, count)
          VALUES (?, ?, ?, 1)
          ON CONFLICT (member_id, usage_type, clan_day)
          DO UPDATE SET count = daily_usage.count + 1`,
    params: [memberId, usageType, clanDay],
  },
});
