import { Screen } from '../../app/screen';

/** Asks for the PIN inside a session: the current one of «Cambiar PIN», or to administer. */
export interface ConfirmPinScreenProps {
  readonly title: 'Escribe tu PIN' | 'Escribe tu PIN para seguir';
  /** Whether leaving has to wait for the answer. */
  readonly onHold: (held: boolean) => void;
  /** Leaves without doing what the PIN was asked for. */
  readonly onBack: () => void;
  /** The server accepted the PIN: on with what it was asked for. */
  readonly onConfirmed: (pin: string) => void;
  /** The session is over, also because of the fifth wrong PIN in a row. */
  readonly onClosed: (error: unknown) => void;
}

/** Placeholder of the contracts of story 1.2. */
export function ConfirmPinScreen({ title }: ConfirmPinScreenProps) {
  return <Screen title={title}>{null}</Screen>;
}
