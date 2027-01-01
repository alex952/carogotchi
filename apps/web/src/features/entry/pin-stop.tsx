import { type PinLockedDetails, pinLockedDetailsSchema } from '@caromagotchi/contracts/auth';
import { tolerant } from '@caromagotchi/contracts/tolerant';
import { ApiError, rateLimitOf } from '../../app/api-client';
import { RateLimitedCard, WarningCard } from '../../app/notice';

/** Why the PIN pad takes no digits for now. */
export type PinStop = PinLockedDetails | { readonly reason: 'rate' };

/** The stop that an answer asks for and its seconds; nothing if it is any other answer. */
export function pinStopOf(error: unknown): readonly [PinStop, number] | undefined {
  const limit = rateLimitOf(error);
  if (limit !== undefined) return [{ reason: 'rate' }, limit];
  if (!(error instanceof ApiError) || error.code !== 'pin_locked') return;
  const lock = tolerant(pinLockedDetailsSchema).parse(error.details);
  return [lock, lock.reason === 'wait' ? lock.retryAfterSeconds : Number.POSITIVE_INFINITY];
}

export function PinStopNotice({ stop }: { readonly stop: PinStop }) {
  switch (stop.reason) {
    case 'rate':
      return <RateLimitedCard />;
    case 'wait':
      return (
        <WarningCard>
          Prueba en <TimeLeft seconds={stop.retryAfterSeconds} />
        </WarningCard>
      );
    case 'reset':
      return (
        <>
          <WarningCard>PIN bloqueado. Pide uno nuevo.</WarningCard>
          <p>
            {stop.resetBy === 'clan'
              ? 'Pide ayuda a quien lleva el clan'
              : 'Pide ayuda a quien lleva tu familia'}
          </p>
        </>
      );
  }
}

/** Rounded up, so that nobody comes back too early. An hour is still said in minutes. */
function TimeLeft({ seconds }: { readonly seconds: number }) {
  if (seconds < 60) return <>menos de un minuto</>;
  const minutes = Math.ceil(seconds / 60);
  if (minutes === 1) {
    return (
      <>
        <b>1</b> minuto
      </>
    );
  }
  const [amount, unit] =
    minutes <= 60 ? [minutes, 'minutos'] : [Math.ceil(seconds / 3600), 'horas'];
  return (
    <>
      <b>{amount}</b> {unit}
    </>
  );
}
