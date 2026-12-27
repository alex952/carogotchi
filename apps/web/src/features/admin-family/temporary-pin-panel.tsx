import { BackRow } from '../../app/button';
import { Screen } from '../../app/screen';

interface TemporaryPinPanelProps {
  readonly memberName: string;
  readonly temporaryPin: string;
  readonly onClose: () => void;
}

/** The only time that a temporary PIN is seen. It is said in person, so nothing copies it. */
export function TemporaryPinPanel({ memberName, temporaryPin, onClose }: TemporaryPinPanelProps) {
  return (
    <Screen title={memberName} before={<BackRow onClick={onClose} />}>
      <div class="card stack">
        <p class="seen-once">{temporaryPin}</p>
        <p>
          <span aria-hidden="true">!</span> Solo se ve ahora
        </p>
      </div>
    </Screen>
  );
}
