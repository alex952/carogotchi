import type { Me } from '@caromagotchi/contracts/auth';
import { Avatar } from '../../app/avatar';
import { PinEntry } from '../entry/pin-entry';
import { verifyPin } from './me-api';

interface ConfirmPinScreenProps {
  readonly me: Me;
  readonly title: 'Escribe tu PIN' | 'Escribe tu PIN para seguir';
  /** The PIN that was accepted here was refused afterwards. */
  readonly wrong?: boolean;
  /** Whether leaving has to wait for the answer. */
  readonly onHold: (held: boolean) => void;
  /** Leaves without doing what the PIN was asked for. */
  readonly onBack: () => void;
  /** The server accepted the PIN: on with what it was asked for. */
  readonly onConfirmed: (pin: string) => void;
  /** The session is over, also because of the fifth wrong PIN in a row. */
  readonly onClosed: (error: unknown) => void;
}

/** Asks for the PIN inside a session: the current one of «Cambiar PIN», or to administer. */
export function ConfirmPinScreen({
  me,
  title,
  wrong = false,
  onHold,
  onBack,
  onConfirmed,
  onClosed,
}: ConfirmPinScreenProps) {
  return (
    <PinEntry
      title={title}
      whose={
        <>
          <Avatar id={me.avatarId} />
          <span class="title">{me.displayName}</span>
        </>
      }
      refused={wrong}
      send={(pin, signal) => verifyPin({ pin }, signal)}
      onHold={onHold}
      onBack={onBack}
      onAccepted={(_answer, pin) => onConfirmed(pin)}
      rejections={['unauthenticated']}
      onRejected={onClosed}
    />
  );
}
