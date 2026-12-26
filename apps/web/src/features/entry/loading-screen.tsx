import { useEffect, useState } from 'preact/hooks';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { mirror, PixelArt } from '../../app/pixel-art';
import { SLOW_MS } from '../../app/use-action';

const EGG = [
  '....kk',
  '...kcc',
  '..kccc',
  '.kcccy',
  '.kcccy',
  'kccccc',
  'kcyccc',
  'kyyycc',
  'kcyccc',
  '.kcccc',
  '..kkcc',
  '....kk',
].map(mirror);

interface LoadingScreenProps {
  readonly failed: boolean;
  /** What made it fail. */
  readonly error?: unknown;
  readonly onRetry: () => void;
}

export function LoadingScreen({ failed, error, onRetry }: LoadingScreenProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main class="screen screen-centred">
      <PixelArt class={failed ? undefined : 'wobble'} rows={EGG} scale={10} />
      <Notice>{failed ? <FailureToast error={error} /> : <p>Un momento…</p>}</Notice>
      {(failed || slow) && <RetryButton onRetry={onRetry} />}
    </main>
  );
}
