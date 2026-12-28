import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { useState } from 'preact/hooks';
import { ApiError, isApiError } from '../../app/api-client';
import { BackRow } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { useFrames } from '../../app/use-frames';
import { useHold } from '../../app/use-hold';
import { eggText, petText } from '../../scene/pet-text';
import { hatch } from './home-api';
import { type NameRefusal, PetNameForm } from './pet-name-form';
import { ProvisionalPet } from './provisional-pet';

interface HatchScreenProps {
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
  const [refusal, setRefusal] = useState<NameRefusal>();
  /** The confirmed birth, while it is shown. */
  const [born, setBorn] = useState<{
    readonly answer: CarogotchiResponse;
    readonly frames: readonly Frame[];
  }>();
  const busy = action.busy || !!born;
  useHold(busy, onHold);

  const frame = useFrames(born?.frames, () => born && onHatched(born.answer));

  const submit = (name: string) => {
    // «Reintentar» runs the same closure, so it sends the same request.
    const commandId = crypto.randomUUID();
    action.run(async (signal) => {
      setRefusal(undefined);
      try {
        const answer = await hatch(egg.id, { commandId, name }, signal);
        if (signal.aborted) return;
        if (answer.carogotchi.ownerId !== egg.ownerId) return onSomebodyElse();
        setBorn({ answer, frames: asksLessMotion() ? STILL : MOTION });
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

  return (
    <Screen title="Ponle nombre" before={<BackRow disabled={busy} onClick={onBack} />}>
      <div class="pet-screen">
        <ProvisionalPet
          stage={frame?.stage ?? 'egg'}
          shift={frame?.shift}
          label={
            born && frame?.stage === 'baby'
              ? petText(born.answer.carogotchi.name, 'baby', 'está bien')
              : eggText(egg.egg)
          }
        />
      </div>
      <PetNameForm
        submitLabel="Listo"
        action={action}
        disabled={busy}
        waiting={action.busy}
        refusal={refusal}
        onEdit={() => setRefusal(undefined)}
        onSubmit={submit}
      />
    </Screen>
  );
}
