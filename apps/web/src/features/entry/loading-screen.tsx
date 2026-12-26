import { useEffect, useState } from 'preact/hooks';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { mirror, PixelArt } from '../../app/pixel-art';

const SLOW_MS = 10_000;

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
  readonly onRetry: () => void;
}

export function LoadingScreen({ failed, onRetry }: LoadingScreenProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main class="screen screen-centred">
      <PixelArt class={failed ? undefined : 'wobble'} rows={EGG} scale={10} />
      <Notice>{failed ? <FailureToast /> : <p>Un momento…</p>}</Notice>
      {(failed || slow) && <RetryButton onRetry={onRetry} />}
    </main>
  );
}
