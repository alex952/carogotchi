import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';

const LENGTH = 4;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

interface PinPadProps {
  readonly disabled: boolean;
  /** The first key of a new PIN, or «Borrar»: what was said about the previous one is over. */
  readonly onEdit: () => void;
  /** With the fourth digit. The pad keeps the PIN until it is erased or `key` changes. */
  readonly onComplete: (pin: string) => void;
}

export function PinPad({ disabled, onEdit, onComplete }: PinPadProps) {
  // In a ref too, because two fast keys can arrive before the next render.
  const pin = useRef('');
  const [count, setCount] = useState(0);

  const update = (next: string) => {
    pin.current = next;
    setCount(next.length);
    onEdit();
  };
  const press = (digit: string) => {
    if (disabled || !navigator.onLine || pin.current.length === LENGTH) return;
    update(pin.current + digit);
    if (pin.current.length === LENGTH) onComplete(pin.current);
  };
  const erase = () => {
    if (!disabled && navigator.onLine) update(pin.current.slice(0, -1));
  };

  const onKey = useRef<((event: KeyboardEvent) => void) | undefined>(undefined);
  onKey.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Backspace') erase();
    else if (DIGITS.includes(event.key)) press(event.key);
  };
  useLayoutEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current?.(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return (
    <>
      <div class="pin-digits" role="status">
        <span class="visually-hidden">{`${count} de ${LENGTH}`}</span>
        {Array.from({ length: LENGTH }, (_, index) => (
          <span key={index} class={index < count ? 'pin-digit pin-digit-on' : 'pin-digit'} />
        ))}
      </div>
      <div class="pin-pad">
        {DIGITS.map((digit) => (
          <Button key={digit} variant="key" disabled={disabled} onClick={() => press(digit)}>
            {digit}
          </Button>
        ))}
        <Button disabled={disabled} onClick={erase}>
          Borrar
        </Button>
      </div>
    </>
  );
}
