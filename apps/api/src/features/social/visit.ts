/** Only this file writes `visits` (AD-90). */
import type { JudgedCarogotchi, People, Services } from '../care/command-parts';

/**
 * Writes down that somebody has seen the Carogotchi of another: once for each Clan day, and 20 of them
 * for each Member and Clan day. Otherwise it saves nothing and says nothing (AD-99).
 */
export async function visit(
  _services: Services,
  _people: People,
  _judged: JudgedCarogotchi,
): Promise<Record<string, never>> {
  throw new Error('not implemented');
}
