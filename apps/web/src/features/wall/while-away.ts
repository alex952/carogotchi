/**
 * What «Mientras no estabas» says and in which order, without a screen, so that its tests need no
 * browser: `apps/api/test/CONTRACTS-8.2.md`. It imports nothing that needs the DOM.
 */
import type {
  DateRow,
  PersonRow,
  WaitingEgg,
  WhileAwayCounts,
  WhileAwayResponse,
} from '@caromagotchi/contracts/wall';

/** One screen of it. */
export type WhileAwayStep =
  | { readonly name: 'egg'; readonly egg: WaitingEgg }
  | { readonly name: 'date'; readonly date: DateRow }
  | { readonly name: 'summary' };

/** There is something to tell, so there is a screen (R345). */
export function hasNews(_answer: Pick<WhileAwayResponse, 'people' | 'eggs'>): boolean {
  throw new Error('not implemented');
}

/** The eggs, the dates and the summary, which is always the last one (R351). */
export function stepsOf(_answer: Pick<WhileAwayResponse, 'eggs' | 'dates'>): WhileAwayStep[] {
  throw new Error('not implemented');
}

/**
 * The Clan day has changed since that answer came, `elapsedMs` ago (R348). Without an answer there is
 * no day to compare with, and it is as if it had.
 */
export function isAnotherDay(
  _answer: Pick<WhileAwayResponse, 'serverNow' | 'nextDayAt'> | undefined,
  _elapsedMs: number,
): boolean {
  throw new Error('not implemented');
}

/** «Musgo y Chispa son amigos», or nothing if either has no name to say (R353). */
export function friendsText(_egg: Pick<WaitingEgg, 'own' | 'other'>): string | undefined {
  throw new Error('not implemented');
}

export type WhileAwayIcon = 'wall-visit' | 'help-feed' | 'gift' | 'date' | 'emote';

/** What somebody did, in the order of the screen and without what they did not do (R356). */
export function countsText(
  _counts: WhileAwayCounts,
): { readonly icon: WhileAwayIcon; readonly text: string }[] {
  throw new Error('not implemented');
}

/** How «Responder» is heard, with the uses that are left (R359). */
export function replyLabel(
  _person: Pick<PersonRow, 'member'>,
  _emotes: WhileAwayResponse['emotes'],
): string {
  throw new Error('not implemented');
}
