import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { displayNameSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ApiError, isApiError } from '../../app/api-client';
import { BackRow } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { ErrorCard, FailureToast, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { hatch } from './home-api';
import { eggText, ProvisionalPet } from './provisional-pet';

export interface HatchScreenProps {
  /** The egg, with `hatchReady`. */
  readonly egg: CarogotchiView;
  /** Whether the answer of the server is on its way: nothing moves until it comes. */
  readonly onHold: (busy: boolean) => void;
  readonly onBack: () => void;
  /** The server has confirmed it, and the birth has been seen. */
  readonly onHatched: (answer: CarogotchiResponse) => void;
  /** The egg is no longer as it was: Casa reads again and explains why. */
  readonly onChanged: (error: unknown) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

interface Frame {
  readonly stage: 'egg' | 'baby';
  readonly shift?: 'left' | 'right';
  readonly ms: number;
}

const MOTION: readonly Frame[] = [
  { stage: 'egg', ms: 300 },
  { stage: 'egg', shift: 'left', ms: 300 },
  { stage: 'egg', shift: 'right', ms: 300 },
  { stage: 'baby', ms: 300 },
];

const STILL: readonly Frame[] = [
  { stage: 'egg', ms: 300 },
  { stage: 'baby', ms: 1000 },
];

const isLessMotion = (): boolean =>
  document.documentElement.classList.contains('less-motion') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

const refusesName = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.code === 'validation_failed' &&
  !!validationFailedDetailsSchema.safeParse(error.details).data?.fields.includes('name');

export function HatchScreen({
  egg,
  onHold,
  onBack,
  onHatched,
  onChanged,
  onSomebodyElse,
  onClosed,
}: HatchScreenProps) {
  const action = useAction({ givesUp: true });
  const [refusal, setRefusal] = useState<'name' | 'limit'>();
  /** The confirmed birth, while it is shown. */
  const [born, setBorn] = useState<{
    readonly answer: CarogotchiResponse;
    readonly frames: readonly Frame[];
  }>();
  const [index, setIndex] = useState(0);
  const busy = action.busy || !!born;
  useHold(busy, onHold);

  const done = useRef(onHatched);
  done.current = onHatched;
  useEffect(() => {
    if (!born) return;
    const timer = setTimeout(() => {
      if (index + 1 < born.frames.length) setIndex(index + 1);
      else done.current(born.answer);
    }, born.frames[index]?.ms);
    return () => clearTimeout(timer);
  }, [born, index]);

  const submit = (name: string) => {
    // «Reintentar» runs the same closure, so it sends the same request.
    const commandId = crypto.randomUUID();
    action.run(async (signal) => {
      setRefusal(undefined);
      try {
        const answer = await hatch(egg.id, { commandId, name }, signal);
        if (signal.aborted) return;
        if (answer.carogotchi.ownerId !== egg.ownerId) return onSomebodyElse();
        setBorn({ answer, frames: isLessMotion() ? STILL : MOTION });
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'state_changed', 'not_found')) return onChanged(error);
        if (isApiError(error, 'daily_limit_reached')) return setRefusal('limit');
        if (refusesName(error)) return setRefusal('name');
        throw error;
      }
    });
  };

  const frame = born?.frames[index];

  return (
    <Screen title="Ponle nombre" before={<BackRow disabled={busy} onClick={onBack} />}>
      <div class="pet-screen">
        <ProvisionalPet
          stage={frame?.stage ?? 'egg'}
          shift={frame?.shift}
          label={
            born && frame?.stage === 'baby'
              ? `${born.answer.carogotchi.name}, cría, está bien`
              : eggText(egg.egg)
          }
        />
      </div>
      <NameForm
        label="Nombre"
        schema={displayNameSchema}
        submitLabel="Listo"
        disabled={busy}
        nameRefused={refusal === 'name'}
        notice={
          action.busy ? (
            <p>Un momento…</p>
          ) : action.failed ? (
            <FailureToast error={action.error} />
          ) : refusal === 'name' ? (
            <ErrorCard>Ese nombre no vale</ErrorCard>
          ) : (
            refusal === 'limit' && (
              <p class="toast">
                <span aria-hidden="true">!</span> Por hoy ya está. Vuelve mañana
              </p>
            )
          )
        }
        onEdit={() => {
          action.dismiss();
          setRefusal(undefined);
        }}
        onSubmit={submit}
      >
        {action.failed && <RetryButton onRetry={action.retry} />}
      </NameForm>
    </Screen>
  );
}
