import type { ComponentChildren, RefObject } from 'preact';
import { Icon } from './icon';
import { keepFocus } from './tab-hold';
import { FOCUS_HOME } from './use-kept-focus';
import { useOnline } from './use-online';

interface ButtonProps {
  readonly children: ComponentChildren;
  /** `element` is the button itself: Safari does not give it the focus when it is clicked. */
  readonly onClick?: (element: HTMLButtonElement) => void;
  readonly type?: 'button' | 'submit';
  readonly variant?:
    | 'primary'
    | 'danger'
    | 'key'
    | 'profile'
    | 'avatar'
    | 'fold'
    | 'action'
    | 'name'
    | 'item';
  readonly disabled?: boolean;
  /** Stays sunken and does not work: what it sent has no answer yet. */
  readonly pressed?: boolean;
  /** Looks disabled but takes the touch, to say why it cannot be done. Not without connection. */
  readonly unavailable?: boolean;
  /** Takes no touch for a moment and looks as always: it could be the second of a double one. */
  readonly settling?: boolean;
  /** It is the one of several that is on: `aria-pressed`. */
  readonly chosen?: boolean;
  /** Its accessible name, when its text is not enough to tell it apart. */
  readonly label?: string;
  /** Whether what the button opens and closes is open. */
  readonly expanded?: boolean;
  /** The id of what tells this button from others with the same text. */
  readonly describedBy?: string;
  /** Takes the focus of a control beside it that goes away. */
  readonly focusHome?: boolean;
  /** For whoever gives it the focus. */
  readonly control?: RefObject<HTMLButtonElement | null>;
  /** Besides those of its variant. */
  readonly class?: string;
  /** Only for what changes nothing outside the screen. */
  readonly worksOffline?: boolean;
  /** The kind of help that it sends, written as `data-help`. */
  readonly help?: string;
  /** «Regalo», «Cita» or «Emote», written as `data-interaction`. */
  readonly interaction?: string;
}

/**
 * A key that is held presses a button again and again, and each time could spend something: only its
 * first press counts, also if the focus comes here with the key already down (D-E06-96).
 */
const dropRepeat = (event: KeyboardEvent): void => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
};

/**
 * Uses `aria-disabled` so that a button that stops working for a moment keeps the focus. A submit
 * button does not stop its form: the form checks by itself.
 */
export function Button({
  children,
  onClick,
  type = 'button',
  variant,
  disabled = false,
  pressed = false,
  unavailable = false,
  settling = false,
  chosen,
  label,
  expanded,
  describedBy,
  focusHome = false,
  control,
  class: extra,
  worksOffline = false,
  help,
  interaction,
}: ButtonProps) {
  const online = useOnline();
  const blocked = disabled || pressed || !(online || worksOffline);
  const looksReady = settling && !blocked && !unavailable;
  const classes = [
    'button',
    variant && `button-${variant}`,
    pressed && 'button-pressed',
    looksReady && 'button-settling',
    extra,
  ];
  return (
    <button
      ref={control}
      type={type}
      class={classes.filter(Boolean).join(' ')}
      aria-disabled={blocked || unavailable || settling}
      aria-pressed={chosen}
      aria-label={label}
      aria-expanded={expanded}
      aria-describedby={describedBy}
      data-help={help}
      data-interaction={interaction}
      {...(focusHome && FOCUS_HOME)}
      onKeyDown={dropRepeat}
      onMouseDown={settling ? keepFocus : undefined}
      onClick={({ currentTarget }) => {
        if (!blocked && !settling) onClick?.(currentTarget);
      }}
    >
      {children}
    </button>
  );
}

interface BackRowProps extends Pick<ButtonProps, 'onClick' | 'disabled' | 'settling'> {
  /** Beside «Atrás». */
  readonly children?: ComponentChildren;
}

/** What a screen that can be left has above its title. */
export function BackRow({ onClick, disabled, settling, children }: BackRowProps) {
  return (
    <div class="row">
      <Button worksOffline disabled={disabled} settling={settling} onClick={onClick}>
        <Icon name="back" />
        Atrás
      </Button>
      {children}
    </div>
  );
}
