import { useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { ErrorCard, FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { choosePin } from './entry-api';
import { PinPad } from './pin-pad';

interface ChoosePinScreenProps {
  readonly onChosen: () => void;
  /** The session is gone, or the PIN was already chosen elsewhere. */
  readonly onRejected: () => void;
}

export function ChoosePinScreen({ onChosen, onRejected }: ChoosePinScreenProps) {
  /** What was written the first time; the server only receives a PIN written twice. */
  const [first, setFirst] = useState<string>();
  const [different, setDifferent] = useState(false);
  const { busy, failed, run, retry, dismiss } = useAction();

  const save = async (newPin: string) => {
    try {
      await choosePin({ newPin });
    } catch (error) {
      if (isApiError(error, 'unauthenticated') || isApiError(error, 'state_changed')) {
        return onRejected();
      }
      throw error;
    }
    onChosen();
  };

  const complete = (pin: string) => {
    if (first === undefined) return setFirst(pin);
    if (first === pin) return run(() => save(pin));
    setFirst(undefined);
    setDifferent(true);
  };

  return (
    <Screen title="Elige un PIN nuevo">
      <Notice>
        {different && <ErrorCard>No son iguales</ErrorCard>}
        {failed && <FailureToast />}
        {first !== undefined && !failed && <p>Otra vez</p>}
      </Notice>
      {failed && <RetryButton onRetry={retry} />}
      <PinPad
        key={first === undefined ? 'first' : 'second'}
        disabled={busy}
        onEdit={() => {
          setDifferent(false);
          dismiss();
        }}
        onComplete={complete}
      />
    </Screen>
  );
}
