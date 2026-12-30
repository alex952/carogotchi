/** What «Visita» says of a date. */
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { HAS_CHANGED } from '../home/changed-text';
import { FRIENDSHIP, heartsText } from './hearts';
import { IS_ASLEEP, IS_EGG } from './help-text';

/** Own cannot go any more. */
export const CHOOSE_ANOTHER = 'Elige otro';

/** Why one's own cannot go, from what is known of it; nothing if it can. */
export function stayReason({
  stage,
  asleep,
  wellbeing,
}: Pick<CarogotchiView, 'stage' | 'asleep' | 'wellbeing'>): string | undefined {
  if (stage === 'egg') return IS_EGG;
  if (asleep) return IS_ASLEEP;
  return wellbeing === 'sick' ? 'Está malito' : undefined;
}

/** Why the server refused a date because of the one that is visited. */
export function dateRefusal(reason: string | undefined): string {
  if (reason === 'asleep') return IS_ASLEEP;
  return reason === 'egg' ? IS_EGG : HAS_CHANGED;
}

export const dateQuestionOf = (own: string, visited: string): string =>
  `¿${own} queda con ${visited}?`;

export const closerText = (own: string, visited: string): string =>
  `${own} y ${visited} son más amigos`;

export const leveledUpText = (level: number): string =>
  level === 1 ? '¡Ya tienen 1 corazón!' : `¡Ya tienen ${level} corazones!`;

/** What a screen reader hears of the scene, once. */
export const dateHeard = (own: string, visited: string, level: number, up: boolean): string =>
  [
    `¡Cita! ${closerText(own, visited)}.`,
    ...(up ? [leveledUpText(level)] : []),
    `${FRIENDSHIP}, ${heartsText(level)}`,
  ].join(' ');
