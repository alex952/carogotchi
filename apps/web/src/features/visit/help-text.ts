import type { HelpKind, HelpState } from '@caromagotchi/contracts/interactions';
import { HAS_CHANGED, IS_ASLEEP } from '../home/changed-text';

/** In the order of the screen. */
export const HELPS: readonly { readonly kind: HelpKind; readonly word: string }[] = [
  { kind: 'feed', word: 'Dar comida' },
  { kind: 'clean', word: 'Limpiar' },
  { kind: 'cheer', word: 'Animar' },
];

/** What is said of an accepted help, unless it is the one that heals. */
export const HELPED: Record<HelpKind, (name: string) => string> = {
  feed: (name) => `${name} ha comido`,
  clean: (name) => `${name} está más limpio`,
  cheer: (name) => `${name} se anima`,
};

export const cured = (name: string): string => `¡${name} ya está bien!`;
/** Somebody else healed it first. */
export const ALREADY_CURED = '¡Ya está curado!';
export const COME_BACK_TOMORROW = 'Vuelve mañana';

export const IS_EGG = 'Es un huevo';
export const NOT_HUNGRY = 'No tiene hambre';

const NOT_NEEDED: Record<HelpKind, string> = {
  feed: NOT_HUNGRY,
  clean: 'Ya está limpio',
  cheer: 'Ya está contento',
};

/** Why the server refused a help, a gift or a date because of how the one that is visited is. */
export function visitedRefusal(reason: string | undefined): string {
  if (reason === 'asleep') return IS_ASLEEP;
  return reason === 'egg' ? IS_EGG : HAS_CHANGED;
}

/** Why a help cannot be given, both without sending it and when the server refuses it. */
export const helpRefusal = (kind: HelpKind, reason: HelpState | string | undefined): string =>
  reason === 'not_needed' ? NOT_NEEDED[kind] : visitedRefusal(reason);
