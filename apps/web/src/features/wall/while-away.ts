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
import { leftOf, leftText } from '../visit/limits';

/** One screen of it. */
export type WhileAwayStep =
  | { readonly name: 'egg'; readonly egg: WaitingEgg }
  | { readonly name: 'date'; readonly date: DateRow }
  | { readonly name: 'summary' };

/** There is something to tell, so there is a screen (R345). */
export const hasNews = ({ people, eggs }: Pick<WhileAwayResponse, 'people' | 'eggs'>): boolean =>
  people.length > 0 || eggs.length > 0;

/** The eggs, the dates and the summary, which is always the last one (R351). */
export const stepsOf = ({
  eggs,
  dates,
}: Pick<WhileAwayResponse, 'eggs' | 'dates'>): WhileAwayStep[] => [
  ...eggs.map((egg) => ({ name: 'egg', egg }) as const),
  ...dates.map((date) => ({ name: 'date', date }) as const),
  { name: 'summary' },
];

/**
 * The Clan day has changed since that answer came, `elapsedMs` ago (R348). Without an answer there is
 * no day to compare with, and it is as if it had.
 */
export const isAnotherDay = (
  answer: Pick<WhileAwayResponse, 'serverNow' | 'nextDayAt'> | undefined,
  elapsedMs: number,
): boolean => !answer || answer.serverNow + elapsedMs >= answer.nextDayAt;

/** «Musgo y Chispa son amigos», or nothing if either has no name to say (R353). */
export const friendsText = ({
  own,
  other,
}: Pick<WaitingEgg, 'own' | 'other'>): string | undefined =>
  own?.name && other?.name ? `${own.name} y ${other.name} son amigos` : undefined;

/** In the order of the screen. */
const COUNTED = {
  'wall-visit': { key: 'visit', word: 'visita' },
  'help-feed': { key: 'help', word: 'ayuda' },
  gift: { key: 'gift', word: 'regalo' },
  date: { key: 'date', word: 'cita' },
  emote: { key: 'emote', word: 'emote' },
} as const satisfies Record<string, { readonly key: keyof WhileAwayCounts; readonly word: string }>;

export type WhileAwayIcon = keyof typeof COUNTED;

/** What the icon counts: its key in `counts`. */
export const countedBy = (icon: WhileAwayIcon): keyof WhileAwayCounts => COUNTED[icon].key;

/** What somebody did, in the order of the screen and without what they did not do (R356). */
export const countsText = (
  counts: WhileAwayCounts,
): { readonly icon: WhileAwayIcon; readonly text: string }[] =>
  (Object.keys(COUNTED) as WhileAwayIcon[]).flatMap((icon) => {
    const { key, word } = COUNTED[icon];
    const count = counts[key];
    return count ? [{ icon, text: `${count} ${word}${count === 1 ? '' : 's'}` }] : [];
  });

/** How «Responder» is heard, with the uses that are left (R359). */
export function replyLabel(
  { member }: Pick<PersonRow, 'member'>,
  emotes: WhileAwayResponse['emotes'],
): string {
  const left = leftOf(emotes);
  return `Responder a ${member.displayName}${left ? `, ${leftText(left)} hoy` : ': vuelve mañana'}`;
}
