import type { CarogotchiView, HatchResponse } from '@caromagotchi/contracts/carogotchi';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { tolerant } from '@caromagotchi/contracts/tolerant';
import { useState } from 'preact/hooks';
import { ApiError, isApiError } from '../../app/api-client';
import { BackRow } from '../../app/button';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { PetScene } from '../../scene/pet-scene';
import type { Played } from '../../scene/use-playing';
import { hatch } from './home-api';
import { type NameRefusal, PetNameForm } from './pet-name-form';

interface HatchScreenProps {
  /** The egg, with `hatchReady`. */
  readonly egg: CarogotchiView;
  /** Whether the answer of the server is on its way: nothing moves until it comes. */
  readonly onHold: (busy: boolean) => void;
  readonly onBack: () => void;
  /** The server has confirmed it, and the birth has been seen. */
  readonly onHatched: (answer: HatchResponse) => void;
  /** The egg is no longer as it was: Casa reads again and explains why. */
  readonly onChanged: (error: unknown) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

const refusesName = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.code === 'validation_failed' &&
  !!tolerant(validationFailedDetailsSchema).safeParse(error.details).data?.fields.includes('name');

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
  const [born, setBorn] = useState<{ readonly pet: CarogotchiView; readonly playing: Played }>();
  const busy = action.busy || !!born;
  useHold(busy, onHold);

  const submit = (name: string) => {
    // «Reintentar» runs the same closure, so it sends the same request.
    const commandId = crypto.randomUUID();
    action.run(async (signal) => {
      setRefusal(undefined);
      try {
        const answer = await hatch(egg.id, { commandId, name }, signal);
        if (signal.aborted) return;
        if (answer.carogotchi.ownerId !== egg.ownerId) return onSomebodyElse();
        setBorn({
          pet: answer.carogotchi,
          playing: { action: 'hatch', onEnd: () => onHatched(answer) },
        });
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
      <PetScene still={!born} carogotchi={born?.pet ?? egg} playing={born?.playing} />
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
