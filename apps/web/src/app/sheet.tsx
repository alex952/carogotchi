import type { ComponentChildren, RefObject } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button';
import { dialogExits } from './dialog-exits';
import { useKeptFocus } from './use-kept-focus';

interface SheetProps {
  /**
   * What was activated to open it, which takes the focus back. Not `document.activeElement`: Safari
   * does not focus a button that is clicked.
   */
  readonly opener: HTMLElement | null;
  /** Its heading, which names the dialog. */
  readonly title: string;
  readonly children: ComponentChildren;
  /**
   * Without it there is no «Cerrar»: what the sheet holds closes it, and needs the `initialFocus`. The
   * focus then comes and goes without scrolling.
   */
  readonly closeButton?: boolean;
  /** Takes the focus when the sheet opens. Without it, «Cerrar» does. */
  readonly initialFocus?: RefObject<HTMLElement | null>;
  /** Something takes the place of the screen, or its answer has come: hidden, with what it holds. */
  readonly hidden?: boolean;
  /** An answer is on its way: neither «Cerrar» nor Esc closes it. */
  readonly busy?: boolean;
  /**
   * What waits is a question over it, which stays on top: if the browser closes this one all the same,
   * it is not opened again, because it would come over the question.
   */
  readonly covered?: boolean;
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
  closeButton = true,
  initialFocus,
  hidden = false,
  busy = false,
  covered = false,
  onClose,
}: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const open = !hidden;
  const exits = dialogExits(dialog, busy || covered, onClose);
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
    const options = { preventScroll: !closeButton };
    initialFocus?.current?.focus(options);
    return () => opener?.focus(options);
  }, []);

  return (
    <dialog
      ref={dialog}
      class="dialog sheet"
      aria-labelledby={titleId}
      onCancel={exits.onCancel}
      // Hidden, it is this component that has closed it.
      onClose={open && !covered ? exits.onClose : undefined}
    >
      <div class="row">
        <h2 id={titleId} class="title">
          {title}
        </h2>
        {closeButton && (
          <Button worksOffline disabled={busy} onClick={onClose}>
            Cerrar
          </Button>
        )}
      </div>
      {children}
    </dialog>
  );
}
