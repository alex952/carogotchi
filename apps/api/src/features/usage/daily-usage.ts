import { care } from '@caromagotchi/content/data';
import type { Guard, SocialUse, Statement, Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { ApiError } from '../api-error';

/**
 * One more game command of the Member on the Clan day of `now`, for the batch that saves it. It is
 * the last check of a command: only what the rules accept counts (E02-REQ-137). The guard repeats
 * it inside the batch.
 */
export async function useCommand(
  store: Store,
  memberId: string,
  now: number,
): Promise<{ readonly guard: Guard; readonly statement: Statement }> {
  const day = clanDay(now);
  const [used] = await store.query<{ count: number }>(
    `SELECT count FROM daily_usage
     WHERE member_id = ? AND usage_type = 'command' AND clan_day = ?`,
    [memberId, day],
  );
  const max = care.dailyCommandMax;
  if (used && used.count >= max) throw new ApiError('daily_limit_reached');
  return {
    guard: { name: 'usageBelow', memberId, usageType: 'command', clanDay: day, max },
    statement: {
      sql: `INSERT INTO daily_usage (member_id, usage_type, clan_day, count)
            VALUES (?, 'command', ?, 1)
            ON CONFLICT (member_id, usage_type, clan_day)
            DO UPDATE SET count = daily_usage.count + 1`,
      params: [memberId, day],
    },
  };
}

/** What the Member has used of each limit of `social` on that Clan day; without a row, 0. One query. */
export async function dailyUsage(
  _store: Store,
  _memberId: string,
  _clanDay: string,
): Promise<Readonly<Record<SocialUse, number>>> {
  throw new Error('not implemented');
}

/**
 * One more use of that type, for the batch that saves it. It neither reads nor counts the commands of
 * `useCommand`, and does not look at how many there are: whoever calls it has read them (AD-94).
 */
export function consumeDaily(
  _memberId: string,
  _usageType: SocialUse,
  _clanDay: string,
  _max: number,
): { readonly guard: Guard; readonly statement: Statement } {
  throw new Error('not implemented');
}
