import type { ItemAction } from '@caromagotchi/contracts/items';
import type { ComponentChildren } from 'preact';
import type { HeldItem } from '../backpack/items';

export interface CareSheetProps {
  readonly action: ItemAction;
  /** Those for that action, as the list has them now. None if they have run out meanwhile. */
  readonly held: readonly HeldItem[];
  /** One touch: without `itemId`, the free one, which is always the first. */
  readonly onChoose: (itemId?: string) => void;
  /** «Cerrar» or Esc. The back of the browser is for whoever opens the sheet (`useCover`). */
  readonly onClose: () => void;
}

/** «¿Qué le das?», «¿Con qué jugáis?» or «¿Con qué lo curas?» */
export function CareSheet(_props: CareSheetProps): ComponentChildren {
  throw new Error('not implemented');
}
