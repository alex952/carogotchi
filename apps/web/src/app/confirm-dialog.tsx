import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button';

interface ConfirmDialogProps {
  readonly question: ComponentChildren;
  /** What goes ahead. */
  readonly yes: string;
  /** There is no way back. */
  readonly danger?: boolean;
  readonly onYes: () => void;
  /** «No», Esc, or the back of the browser. */
  readonly onNo: () => void;
}

/** Opens with the focus on «No», and gives it back to where it was. */
export function ConfirmDialog({ question, yes, danger = false, onYes, onNo }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLDivElement>(null);
  const questionId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    safe.current?.querySelector('button')?.focus();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      class="dialog"
      aria-labelledby={questionId}
      onCancel={(event) => {
        event.preventDefault();
        onNo();
      }}
    >
      <p id={questionId}>{question}</p>
      <div class="row">
        <Button variant={danger ? 'danger' : undefined} onClick={onYes}>
          {yes}
        </Button>
        <div ref={safe}>
          <Button variant="primary" worksOffline onClick={onNo}>
            No
          </Button>
        </div>
      </div>
    </dialog>
  );
}
