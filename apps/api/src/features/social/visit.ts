/** Only this file writes `visits` (AD-90). */
import { limits } from '@caromagotchi/content/data';
import type { Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { newFact } from '../activity/facts';
import {
  factsOf,
  type JudgedCarogotchi,
  type People,
  readJudged,
  type Services,
} from '../care/command-parts';
import { consumeDaily, dailyUsage } from '../usage/daily-usage';

/**
 * Writes down that somebody has seen the Carogotchi of another: once for each Clan day, and 20 of them
 * for each Member and Clan day. Otherwise it saves nothing and says nothing (AD-99).
 */
export async function visit(
  { store, now }: Services,
  people: People,
  judged: JudgedCarogotchi,
): Promise<Record<string, never>> {
  const { memberId } = people.actor;
  const day = clanDay(now);
  if (await hasVisited(store, memberId, judged.id, day)) return {};
  if ((await dailyUsage(store, memberId, day)).visit >= limits.visit) return {};

  const carogotchi = await readJudged(store, judged);
  const use = consumeDaily(memberId, 'visit', day, limits.visit);
  await store.commitBatch({
    guards: [
      { name: 'memberActive', memberId },
      { name: 'memberActive', memberId: people.owner.memberId },
      use.guard,
    ],
    statements: [
      {
        sql: `INSERT INTO visits (visitor_member_id, carogotchi_id, clan_day, visited_at)
              VALUES (?, ?, ?, ?)`,
        params: [memberId, judged.id, day, now],
      },
      use.statement,
    ],
    facts: [newFact({ ...factsOf(carogotchi, people, now), type: 'visit.made', payload: {} })],
  });
  return {};
}

async function hasVisited(
  store: Store,
  visitorId: string,
  carogotchiId: string,
  day: string,
): Promise<boolean> {
  const found = await store.query(
    `SELECT visited_at FROM visits
     WHERE visitor_member_id = ? AND carogotchi_id = ? AND clan_day = ?`,
    [visitorId, carogotchiId, day],
  );
  return found.length > 0;
}
