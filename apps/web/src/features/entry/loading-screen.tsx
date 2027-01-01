import { useEffect, useState } from 'preact/hooks';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { EGG } from '../../app/provisional-art';
import { SLOW_MS } from '../../app/use-action';

interface LoadingScreenProps {
  readonly failed: boolean;
  /** What made it fail. */
  readonly error?: unknown;
  /** Without it, what is waited for goes on by itself, and there is nothing to try again. */
  readonly onRetry?: () => void;
}

export function LoadingScreen({ failed, error, onRetry }: LoadingScreenProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main class="screen screen-centred">
      <PixelArt class={failed ? undefined : 'wobble'} rows={EGG} scale={6} />
      <Notice>{failed ? <FailureToast error={error} /> : <p>Un momento…</p>}</Notice>
      {onRetry && (failed || slow) && <RetryButton onRetry={onRetry} />}
    </main>
  );
}
