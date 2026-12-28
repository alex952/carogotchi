import type { Item } from '@caromagotchi/content/items-schema';
import { ItemIcon } from '../../app/item-icon';
import { PixelArt } from '../../app/pixel-art';
import { KEY_HEAL } from '../../app/provisional-art';
import { Sheet } from '../../app/sheet';
import { METERS } from '../home/pet-care';
import { effectsOf, type ItemEffect } from './items';

interface ItemSheetProps {
  readonly item: Item;
  readonly quantity: number;
  readonly onClose: () => void;
}

/** What an item is for. It opens with the focus on «Cerrar». */
export function ItemSheet({ item, quantity, onClose }: ItemSheetProps) {
  return (
    <Sheet title={item.name} onClose={onClose}>
      <div class="stack sheet-body">
        <div class="item-held">
          <ItemIcon itemId={item.id} scale={3} />
          <p>
            Tienes <strong>{quantity}</strong>
          </p>
        </div>
        <ul class="list">
          {effectsOf(item).map((effect) => (
            <li key={effect.raises} class="item-effect">
              <EffectRow effect={effect} />
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}

function EffectRow({ effect }: { readonly effect: ItemEffect }) {
  if (effect.raises === 'health') {
    return (
      <>
        <PixelArt rows={KEY_HEAL} scale={2} />
        Cura
      </>
    );
  }
  const meter = METERS.find(({ stat }) => stat === effect.raises);
  if (!meter) return null;
  return (
    <>
      <PixelArt rows={meter.icon} scale={2} />
      <span class="visually-hidden">{`${meter.name}, más ${effect.segments}`}</span>
      <span aria-hidden="true">{meter.name}</span>
      <span class="item-raise" aria-hidden="true">
        +{effect.segments}
      </span>
    </>
  );
}
