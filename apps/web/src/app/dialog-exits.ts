import type { RefObject } from 'preact';

/**
 * The ways out of a modal dialog that the browser itself gives. While `busy`, none of them leaves.
 * For a `dialog` of the screen: `onCancel` is Esc, and `onClose` a browser that closes it all the
 * same the second time that it is asked to.
 */
export function dialogExits(
  dialog: RefObject<HTMLDialogElement | null>,
  busy: boolean,
  leave: () => void,
) {
  return {
    onCancel: (event: Event) => {
      event.preventDefault();
      if (!busy) leave();
    },
    onClose: () => {
      // The event comes late: by then the dialog can have gone, or be open again.
      if (!dialog.current || dialog.current.open) return;
      if (busy) dialog.current.showModal();
      else leave();
    },
  };
}
