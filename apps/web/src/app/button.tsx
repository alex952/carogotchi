import type { ComponentChildren } from 'preact';
import { Icon } from './icon';
import { useOnline } from './use-online';

interface ButtonProps {
  readonly children: ComponentChildren;
  readonly onClick?: () => void;
  readonly type?: 'button' | 'submit';
  readonly variant?: 'primary' | 'key' | 'profile' | 'avatar';
  readonly disabled?: boolean;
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
  worksOffline = false,
}: ButtonProps) {
  const online = useOnline();
  const blocked = disabled || !(online || worksOffline);
  return (
    <button
      type={type}
      class={variant ? `button button-${variant}` : 'button'}
      aria-disabled={blocked}
      onClick={() => {
        if (!blocked) onClick?.();
      }}
    >
      {children}
    </button>
  );
}

export function BackButton({ onClick, disabled }: Pick<ButtonProps, 'onClick' | 'disabled'>) {
  return (
    <Button worksOffline disabled={disabled} onClick={onClick}>
      <Icon name="back" />
      Atrás
    </Button>
  );
}
