import type { ComponentChildren, RefObject } from 'preact';

export interface SheetProps {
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
 * to what opened it. It comes from `features/home/rename-sheet.tsx`, which does not use it yet.
 */
export function Sheet(_props: SheetProps): never {
  throw new Error('not implemented');
}
