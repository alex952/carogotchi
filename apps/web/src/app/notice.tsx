import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { isApiError } from './api-client';
import { Button } from './button';
import { Icon } from './icon';

interface NoticeProps {
  readonly children: ComponentChildren;
  /** Something to see before going on: with large text the person may be too far down for it. */
  readonly reveal?: boolean;
}

/** Always on the page, because a live region only announces what changes inside it. */
export function Notice({ children, reveal = false }: NoticeProps) {
  const region = useRef<HTMLDivElement>(null);
  // At once, without a transition: there is no motion to reduce.
  useLayoutEffect(() => {
    if (reveal) region.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [reveal]);
  return (
    <div ref={region} class="notice" role="status">
      {children}
    </div>
  );
}

export function ErrorCard({ children }: { readonly children: ComponentChildren }) {
  return (
    <p class="card">
      <span aria-hidden="true">✕</span> {children}
    </p>
  );
}

/** Nothing was wrong with what the person did, but it cannot go on like this. */
export function WarningCard({ children }: { readonly children: ComponentChildren }) {
  return (
    <p class="card">
      <span aria-hidden="true">!</span> {children}
    </p>
  );
}

export const RateLimitedCard = () => <WarningCard>Vas muy deprisa. Espera un minuto.</WarningCard>;

/** Goes beside a `Notice` and not inside: the button is not part of the announcement. */
export function RetryButton({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <Button onClick={onRetry}>
      <Icon name="retry" />
      Reintentar
    </Button>
  );
}

/** `error` is what the action threw. */
export function FailureToast({ error }: { readonly error?: unknown }) {
  if (isApiError(error, 'rate_limited')) return <RateLimitedCard />;
  return (
    <p class="toast">
      <span aria-hidden="true">!</span> No ha podido ser
    </p>
  );
}
