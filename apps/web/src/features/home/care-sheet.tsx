import type { ItemAction } from '@caromagotchi/contracts/items';
import { useRef } from 'preact/hooks';
import { Button } from '../../app/button';
import { ItemIcon } from '../../app/item-icon';
import { Sheet } from '../../app/sheet';
import { TabIcon } from '../../app/tab-icon';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { type HeldItem, labelOf } from '../backpack/items';

export interface CareSheetProps {
  /** The key that opened it. */
  readonly opener: Element;
  readonly action: ItemAction;
  /** Those for that action, as the list has them now. None if they have run out meanwhile. */
  readonly held: readonly HeldItem[];
  /** One touch: without `itemId`, the free one, which is always the first. */
  readonly onChoose: (itemId?: string) => void;
  /** «Cerrar» or Esc. The back of the browser is for whoever opens the sheet (`useCover`). */
  readonly onClose: () => void;
}

const TEXTS: Record<ItemAction, { readonly title: string; readonly free: string }> = {
  feed: { title: '¿Qué le das?', free: 'Comida de casa' },
  play: { title: '¿Con qué jugáis?', free: 'Jugar sin nada' },
  heal: { title: '¿Con qué lo curas?', free: 'Cuidados de casa' },
};

/** «¿Qué le das?», «¿Con qué jugáis?» or «¿Con qué lo curas?» */
export function CareSheet({ opener, action, held, onChoose, onClose }: CareSheetProps) {
  const free = useRef<HTMLButtonElement>(null);
  // The sheet comes up where the key was: the second touch of a double one falls on an option.
  const ready = useSettled(DOUBLE_TOUCH_MS);
  const { title, free: freeName } = TEXTS[action];
  return (
    <Sheet opener={opener} title={title} initialFocus={free} onClose={onClose}>
      <ul class="sheet-body care-options">
        <li>
          <Button
            class="care-option"
            control={free}
            focusHome
            settling={!ready}
            onClick={() => onChoose()}
          >
            <TabIcon name="tab-home" />
            <span class="care-option-name">{freeName}</span>
          </Button>
        </li>
        {held.map((one) => (
          <li key={one.item.id}>
            <Button
              class="care-option"
              focusHome
              settling={!ready}
              onClick={() => onChoose(one.item.id)}
            >
              <span class="visually-hidden">{labelOf(one)}</span>
              <ItemIcon itemId={one.item.id} scale={2} />
              <span class="care-option-name" aria-hidden="true">
                {one.item.name}
              </span>
              <span class="quantity-badge" aria-hidden="true">
                {one.quantity}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
