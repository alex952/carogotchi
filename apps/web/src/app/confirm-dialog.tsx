import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button';
import { dialogExits } from './dialog-exits';
import { dropHeld, holdTabs } from './tab-hold';
import { DOUBLE_TOUCH_MS, useSettled } from './use-settled';

interface ConfirmDialogProps {
  readonly question: ComponentChildren;
  /** What the person may not expect, after the question. */
  readonly warning?: string;
  /** What goes ahead. */
  readonly yes: string;
  /** The safe one. */
  readonly no?: string;
  /** There is no way back. */
  readonly danger?: boolean;
  /**
   * Which one is the main button. The safe one, except in «¿Usar …?» (D-E04-21), which spends
   * something: there what goes ahead takes no touch at first (D-E04-34).
   */
  readonly main?: 'yes' | 'no';
  /**
   * What opens it is where its buttons come: for a moment they take no touch, and the keyboard works
   * (D-E05-69).
   */
  readonly underFinger?: boolean;
  /**
   * The bar of the tabs waits a moment once it closes. Not over a sheet that stays, where «No» starts
   * no wait (D-E06-80): whoever closes it holds the tabs when it has to.
   */
  readonly holdsOnClose?: boolean;
  /** The answer is on its way: what goes ahead stays sunken and nothing closes it. */
  readonly busy?: boolean;
  readonly onYes: () => void;
  /** The safe one, Esc, or the back of the browser. */
  readonly onNo: () => void;
}

/** Opens with the focus on the safe button, and gives it back to where it was. */
export function ConfirmDialog({
  question,
  warning,
  yes,
  no = 'No',
  danger = false,
  main = 'no',
  underFinger = false,
  holdsOnClose = true,
  busy = false,
  onYes,
  onNo,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLDivElement>(null);
  const questionId = useId();
  const warningId = useId();
  const ready = useSettled(DOUBLE_TOUCH_MS);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (underFinger) holdTabs();
    // The buttons come last: with large text they may be out of sight, and the question comes first.
    const button = safe.current?.querySelector('button');
    button?.focus({ preventScroll: true });
    element?.scrollTo(0, 0);
    // «¿Usar …?», short, scrolls down only as far as the focused «No» needs to be whole. The others
    // open at their start: there the consequence has to be read first.
    if (main === 'yes') button?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return () => {
      element?.close();
      if (holdsOnClose) holdTabs();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      class="dialog"
      aria-labelledby={questionId}
      aria-describedby={warning && warningId}
      {...dialogExits(dialog, busy, onNo)}
    >
      <p id={questionId}>{question}</p>
      {warning && <p id={warningId}>{warning}</p>}
      <div class="row" onClickCapture={underFinger ? dropHeld : undefined}>
        <Button
          variant={danger ? 'danger' : main === 'yes' ? 'primary' : undefined}
          pressed={busy}
          settling={main === 'yes' && !ready}
          onClick={onYes}
        >
          {yes}
        </Button>
        <div ref={safe}>
          <Button
            variant={main === 'no' ? 'primary' : undefined}
            disabled={busy}
            worksOffline
            onClick={onNo}
          >
            {no}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
