import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { isApiError } from './api-client';
import { Button } from './button';
import { Icon, WarningIcon } from './icon';
import type { Message } from './toast-queue';
import type { useAction } from './use-action';
import { FOCUS_HOME } from './use-kept-focus';
import { useOnline } from './use-online';

interface NoticeProps {
  readonly children: ComponentChildren;
  /**
   * Names something to see before going on, which with large text may be out of view. Another name
   * brings the notice into view again.
   */
  readonly reveal?: string | false;
  /** After it has come into view: what has to stay there even if the notice does not. */
  readonly onRevealed?: () => void;
  /** The button after it comes into view too: where both do not fit, it is the button that does. */
  readonly withButton?: boolean;
  /** Takes no room while it says nothing. */
  readonly compact?: boolean;
}

/** Always on the page, because a live region only announces what changes inside it. */
export function Notice({
  children,
  reveal = false,
  onRevealed,
  withButton = false,
  compact = false,
}: NoticeProps) {
  const region = useRef<HTMLDivElement>(null);
  const online = useOnline();
  // Also when the offline band comes, because it can cover a message that was in view. At once,
  // without a transition: there is no motion to reduce.
  useLayoutEffect(() => {
    if (!reveal) return;
    region.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    // After the notice, so that it has the last word.
    const button = withButton ? region.current?.nextElementSibling : undefined;
    if (button?.matches('.button')) {
      button.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    onRevealed?.();
  }, [reveal, online]);
  return (
    <div
      ref={region}
      class={compact ? 'notice notice-compact' : 'notice'}
      role="status"
      tabIndex={-1}
      {...FOCUS_HOME}
    >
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
      <WarningIcon />
      {children}
    </p>
  );
}

/** What the person asked for is done. */
export function DoneCard({ children }: { readonly children: ComponentChildren }) {
  return (
    <p class="card">
      <span aria-hidden="true">✓</span> {children}
    </p>
  );
}

export const RateLimitedCard = () => <WarningCard>Vas muy deprisa. Espera un minuto.</WarningCard>;

/** Goes beside a `Notice` and not inside: the button is not part of the announcement. */
export function RetryButton({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <Button class="retry" onClick={onRetry}>
      <Icon name="retry" />
      Reintentar
    </Button>
  );
}

/** Goes in a `Notice`. */
export const Toast = ({ message: { text, done } }: { readonly message: Message }) => (
  <p class="toast">
    {done ? <span aria-hidden="true">✓ </span> : <WarningIcon />}
    {text}
  </p>
);

/** The Member has already saved every game command of the day. */
export const DAILY_LIMIT = 'Por hoy ya está. Vuelve mañana';

export const DailyLimitToast = () => <Toast message={{ text: DAILY_LIMIT }} />;

/** `error` is what the action threw. */
export function FailureToast({ error }: { readonly error?: unknown }) {
  if (isApiError(error, 'rate_limited')) return <RateLimitedCard />;
  return <Toast message={{ text: 'No ha podido ser' }} />;
}

interface OpeningNoticeProps {
  /** The first read of the screen. */
  readonly opening: ReturnType<typeof useAction>;
  /** Without anything to show, it says that it waits or that it has failed. */
  readonly isEmpty: boolean;
}

/** What a screen that is filled with a read says until there is something to show. */
export function OpeningNotice({ opening, isEmpty }: OpeningNoticeProps) {
  const failed = isEmpty && opening.failed;
  return (
    <>
      <Notice compact reveal={failed && 'failed'}>
        {failed ? (
          <FailureToast error={opening.error} />
        ) : (
          isEmpty && <p class="visually-hidden">Un momento…</p>
        )}
      </Notice>
      {isEmpty && (opening.failed || opening.slow) && <RetryButton onRetry={opening.retry} />}
    </>
  );
}
