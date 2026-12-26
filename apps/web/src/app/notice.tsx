import type { ComponentChildren } from 'preact';
import { Button } from './button';
import { Icon } from './icon';

/** Always on the page, because a live region only announces what changes inside it. */
export function Notice({ children }: { readonly children: ComponentChildren }) {
  return (
    <div class="notice" role="status">
      {children}
    </div>
  );
}

export function ErrorCard({ children }: { readonly children: string }) {
  return (
    <p class="card">
      <span aria-hidden="true">✕</span> {children}
    </p>
  );
}

/** Goes beside a `Notice` and not inside: the button is not part of the announcement. */
export function RetryButton({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <Button onClick={onRetry}>
      <Icon name="retry" />
      Reintentar
    </Button>
  );
}

export function FailureToast() {
  return (
    <p class="toast">
      <span aria-hidden="true">!</span> No ha podido ser
    </p>
  );
}
