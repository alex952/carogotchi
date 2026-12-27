import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button';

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
  onYes,
  onNo,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLDivElement>(null);
  const questionId = useId();
  const warningId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // The buttons come last: with large text they may be out of sight, and the question comes first.
    safe.current?.querySelector('button')?.focus({ preventScroll: true });
    element?.scrollTo(0, 0);
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      class="dialog"
      aria-labelledby={questionId}
      aria-describedby={warning && warningId}
      onCancel={(event) => {
        event.preventDefault();
        onNo();
      }}
    >
      <p id={questionId}>{question}</p>
      {warning && <p id={warningId}>{warning}</p>}
      <div class="row">
        <Button variant={danger ? 'danger' : undefined} onClick={onYes}>
          {yes}
        </Button>
        <div ref={safe}>
          <Button variant="primary" worksOffline onClick={onNo}>
            {no}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
