import type { TargetedSubmitEvent } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { ErrorCard, FailureToast, Notice, RateLimitedCard, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { usePause } from '../../app/use-pause';
import { redeemCode } from './entry-api';
import { pinStopOf } from './pin-stop';

export function CodeScreen({ onRedeemed }: { readonly onRedeemed: () => void }) {
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const { reason: limited, pause } = usePause<true>();
  const { busy, failed, run, retry, dismiss } = useAction();

  const redeem = async (code: string) => {
    try {
      await redeemCode({ code });
    } catch (error) {
      const stopped = pinStopOf(error);
      if (stopped) return pause(true, stopped[1]);
      if (!isApiError(error, 'family_code_invalid')) throw error;
      setInvalid(true);
      field.current?.focus();
      return;
    }
    onRedeemed();
  };

  const submit = (event: TargetedSubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = field.current?.value.trim();
    if (!code) return field.current?.focus();
    if (!navigator.onLine || limited) return;
    setInvalid(false);
    run(() => redeem(code));
  };

  return (
    <Screen title="Caromagotchi">
      <form class="stack" onSubmit={submit}>
        <label class="title" for="family-code">
          Código de Familia
        </label>
        <input
          ref={field}
          id="family-code"
          class="field"
          type="text"
          maxLength={64}
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
          aria-invalid={invalid}
          aria-describedby="family-code-notice"
          onInput={() => {
            setInvalid(false);
            dismiss();
          }}
        />
        <div id="family-code-notice">
          <Notice>
            {invalid && <ErrorCard>Ese código no vale. Pide otro.</ErrorCard>}
            {limited && <RateLimitedCard />}
            {failed && <FailureToast />}
          </Notice>
        </div>
        {failed && <RetryButton onRetry={retry} />}
        <Button type="submit" variant="primary" disabled={busy || limited}>
          <Icon name="enter" />
          Entrar
        </Button>
      </form>
    </Screen>
  );
}
