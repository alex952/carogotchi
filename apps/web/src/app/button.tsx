import type { ComponentChildren } from 'preact';
import { Icon } from './icon';
import { FOCUS_HOME } from './use-kept-focus';
import { useOnline } from './use-online';

interface ButtonProps {
  readonly children: ComponentChildren;
  readonly onClick?: () => void;
  readonly type?: 'button' | 'submit';
  readonly variant?: 'primary' | 'danger' | 'key' | 'profile' | 'avatar' | 'fold';
  readonly disabled?: boolean;
  /** Whether what the button opens and closes is open. */
  readonly expanded?: boolean;
  /** The id of what tells this button from others with the same text. */
  readonly describedBy?: string;
  /** Takes the focus of a control beside it that goes away. */
  readonly focusHome?: boolean;
  /** Only for what changes nothing outside the screen. */
  readonly worksOffline?: boolean;
}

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
  expanded,
  describedBy,
  focusHome = false,
  worksOffline = false,
}: ButtonProps) {
  const online = useOnline();
  const blocked = disabled || !(online || worksOffline);
  return (
    <button
      type={type}
      class={variant ? `button button-${variant}` : 'button'}
      aria-disabled={blocked}
      aria-expanded={expanded}
      aria-describedby={describedBy}
      {...(focusHome && FOCUS_HOME)}
      onClick={() => {
        if (!blocked) onClick?.();
      }}
    >
      {children}
    </button>
  );
}

interface BackRowProps extends Pick<ButtonProps, 'onClick' | 'disabled'> {
  /** Beside «Atrás». */
  readonly children?: ComponentChildren;
}

/** What a screen that can be left has above its title. */
export function BackRow({ onClick, disabled, children }: BackRowProps) {
  return (
    <div class="row">
      <Button worksOffline disabled={disabled} onClick={onClick}>
        <Icon name="back" />
        Atrás
      </Button>
      {children}
    </div>
  );
}
