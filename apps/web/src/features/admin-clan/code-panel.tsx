import { useState } from 'preact/hooks';
import { BackButton, Button } from '../../app/button';
import { DoneCard, FailureToast, Notice } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';

interface CodePanelProps {
  readonly familyName: string;
  readonly familyCode: string;
  readonly onClose: () => void;
}

/** The only time that the code of a Family is seen. Nothing keeps it once this closes. */
export function CodePanel({ familyName, familyCode, onClose }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const { busy, failed, run } = useAction();
  return (
    <Screen
      title={familyName}
      before={
        <div class="row">
          <BackButton onClick={onClose} />
        </div>
      }
    >
      <div class="card stack">
        <p class="family-code">{familyCode}</p>
        <p>
          <span aria-hidden="true">!</span> Solo se ve ahora
        </p>
      </div>
      <Button
        variant="primary"
        worksOffline
        disabled={busy}
        onClick={() =>
          run(async () => {
            setCopied(false);
            await navigator.clipboard.writeText(familyCode);
            setCopied(true);
          })
        }
      >
        Copiar
      </Button>
      <Notice reveal={(copied || failed) && 'copied'}>
        {copied && <DoneCard>Hecho</DoneCard>}
        {failed && <FailureToast />}
      </Notice>
    </Screen>
  );
}
