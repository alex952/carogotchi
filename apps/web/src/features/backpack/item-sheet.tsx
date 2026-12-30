import type { Item } from '@caromagotchi/content/items-schema';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { ItemIcon } from '../../app/item-icon';
import { FailureToast, Notice, Toast } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { KEY_HEAL } from '../../app/provisional-art';
import { Sheet } from '../../app/sheet';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { HAS_CHANGED, refusalText } from '../home/changed-text';
import type { Known } from '../home/freshness';
import { METERS } from '../home/pet-care';
import { actionOf, effectsOf, type ItemEffect } from './items';

interface ItemSheetProps {
  /** The tile that opened it. */
  readonly opener: HTMLElement | null;
  readonly item: Item;
  readonly quantity: number;
  /** The question takes its place: hidden, with what it holds. */
  readonly hidden: boolean;
  /** A use has no answer yet. */
  readonly busy: boolean;
  /** The Carogotchis as known now, or nothing before the first read. */
  readonly pets: () => Known | undefined;
  /** Reads them. Throws what says nothing about the session; nothing if there is none to go on. */
  readonly readPets: () => Promise<Known | undefined>;
  /** The one with which it would be used: that of Casa. */
  readonly shownOf: (pets: readonly CarogotchiView[]) => CarogotchiView | undefined;
  /** «Usar» has been touched: what was said on the page goes away. */
  readonly onUse: () => void;
  /** It can be used with that one, as far as this page knows: the question comes next. */
  readonly onAsk: (pet: CarogotchiView) => void;
  /** «Ir al Clan», to visit whoever it is given to. */
  readonly onClan: () => void;
  readonly onClose: () => void;
}

/**
 * What an item is for, «Usar», which has the focus, and «Regalar». Why it cannot be used is said
 * here. Nothing is given from here: «Regalar» says where it is done (D-E06-83).
 */
export function ItemSheet({
  opener,
  item,
  quantity,
  hidden,
  busy,
  pets,
  readPets,
  shownOf,
  onUse,
  onAsk,
  onClan,
  onClose,
}: ItemSheetProps) {
  const useButton = useRef<HTMLButtonElement>(null);
  const looking = useAction({ givesUp: true });
  /** A new object each time, so that the same one is announced again. */
  const [reason, setReason] = useState<Message>();
  /** «Regalar» has been touched: it stays so until the sheet closes. */
  const [giving, setGiving] = useState(false);
  const toClan = useRef<HTMLButtonElement>(null);

  /** «Ir al Clan» comes where «Regalar» was: the second touch of a double one falls on it. */
  const ready = useSettled(DOUBLE_TOUCH_MS, !giving);

  useLayoutEffect(() => {
    if (giving) toClan.current?.focus();
  }, [giving]);

  // After the sheet has opened, also when it comes back from the question.
  useLayoutEffect(() => {
    if (!hidden) useButton.current?.focus();
  }, [hidden]);

  const decide = ({ carogotchis }: Known) => {
    const pet = shownOf(carogotchis);
    if (!pet || pet.egg) return setReason({ text: 'Todavía no puede usarlo' });
    const action = actionOf(item);
    const can = pet.actions?.[action];
    if (can !== 'ok') return setReason({ text: refusalText(action, can) ?? HAS_CHANGED });
    onAsk(pet);
  };

  const tryToUse = () => {
    setReason(undefined);
    onUse();
    const known = pets();
    if (known) {
      looking.dismiss();
      return decide(known);
    }
    looking.run(async (signal) => {
      const read = await readPets();
      if (read && !signal.aborted) decide(read);
    });
  };

  return (
    <Sheet opener={opener} title={item.name} hidden={hidden} onClose={onClose}>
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
      <Notice compact reveal={looking.failed ? 'failed' : (reason?.text ?? false)}>
        {looking.failed ? (
          <FailureToast error={looking.error} />
        ) : (
          reason && <Toast key={reason} message={reason} />
        )}
      </Notice>
      <Button
        // One main action: after «Regalar» it is «Ir al Clan».
        variant={giving ? undefined : 'primary'}
        class="sheet-end"
        control={useButton}
        pressed={busy || looking.busy}
        onClick={tryToUse}
      >
        Usar
      </Button>
      {giving ? (
        <>
          <p class="sheet-give">Visita a alguien para regalar</p>
          <Button
            key="clan"
            variant="primary"
            class="sheet-end"
            control={toClan}
            worksOffline
            settling={!ready}
            onClick={onClan}
          >
            Ir al Clan
          </Button>
        </>
      ) : (
        <Button key="give" class="sheet-end" worksOffline onClick={() => setGiving(true)}>
          Regalar
        </Button>
      )}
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
