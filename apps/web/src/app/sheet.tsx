import type { ComponentChildren, RefObject } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button';
import { useKeptFocus } from './use-kept-focus';

export interface SheetProps {
  /**
   * What was activated to open it, which takes the focus back. Not `document.activeElement`: Safari
   * does not focus a button that is clicked.
   */
  readonly opener: Element | null;
  /** Its heading, which names the dialog. */
  readonly title: string;
  readonly children: ComponentChildren;
  /** Takes the focus when the sheet opens. Without it, «Cerrar» does. */
  readonly initialFocus?: RefObject<HTMLElement | null>;
  /** Something takes the place of the screen, or its answer has come: hidden, with what it holds. */
  readonly hidden?: boolean;
  /** An answer is on its way: neither «Cerrar» nor Esc closes it. */
  readonly busy?: boolean;
  /** «Cerrar» or Esc. The back of the browser is for whoever opens the sheet (`useCover`). */
  readonly onClose: () => void;
}

/**
 * `sheet` of DESIGN.md: a modal dialog at the bottom of the window. On leaving, the focus goes back
 * to what opened it.
 */
export function Sheet({
  opener,
  title,
  children,
  initialFocus,
  hidden = false,
  busy = false,
  onClose,
}: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** As it was when the sheet opened. */
  const from = useRef(opener);
  const titleId = useId();
  const open = !hidden;
  useKeptFocus(dialog);

  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    // The browser gives the focus to the first control, «Cerrar».
    element?.showModal();
    return () => element?.close();
  }, [open]);

  // After the one above, so that on leaving the dialog has closed and the page takes the focus.
  useLayoutEffect(() => {
    initialFocus?.current?.focus();
    return () => {
      if (from.current instanceof HTMLElement) from.current.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      class="dialog sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      // A browser may close it all the same the second time that it is asked to.
      onClose={() => {
        // The event comes late: by then the sheet can have gone, or be open again.
        if (!open || !dialog.current || dialog.current.open) return;
        if (busy) dialog.current.showModal();
        else onClose();
      }}
    >
      <div class="row">
        <h2 id={titleId} class="title">
          {title}
        </h2>
        <Button worksOffline disabled={busy} onClick={onClose}>
          Cerrar
        </Button>
      </div>
      {children}
    </dialog>
  );
}
