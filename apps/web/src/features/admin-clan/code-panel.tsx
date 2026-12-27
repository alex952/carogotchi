import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { DoneCard, FailureToast, Notice } from '../../app/notice';
import { SeenOnceScreen } from '../../app/seen-once-screen';
import { useAction } from '../../app/use-action';

interface CodePanelProps {
  readonly familyName: string;
  readonly familyCode: string;
  readonly onClose: () => void;
}

/** The code of a Family, which is sent on: unlike a PIN, it can be copied. */
export function CodePanel({ familyName, familyCode, onClose }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const { busy, failed, run } = useAction();
  return (
    <SeenOnceScreen title={familyName} secret={familyCode} onClose={onClose}>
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
    </SeenOnceScreen>
  );
}
