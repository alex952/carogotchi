interface Uses {
  readonly used: number;
  readonly max: number;
}

const leftOf = ({ used, max }: Uses): number => Math.max(0, max - used);

interface LimitCounterProps extends Uses {
  /** Written as `data-limit`, when nothing around it says which limit this is. */
  readonly kind?: 'gift' | 'emote';
}

/** A square for each use of the day, the ones that are left first. Not heard: words say it. */
export function LimitCounter({ kind, used, max }: LimitCounterProps) {
  const left = leftOf({ used, max });
  return (
    <span class="limit-counter" data-limit={kind} aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <span key={index} class="limit-square" data-full={index < left ? 'true' : 'false'} />
      ))}
    </span>
  );
}

interface LimitRowProps extends Uses {
  readonly word: string;
}

/** `limit-counter` in a row of its own, with its word: «Ayudas de hoy». */
export function LimitRow({ word, used, max }: LimitRowProps) {
  const left = leftOf({ used, max });
  return (
    <p class="limit-row" data-limit="help">
      <span class="visually-hidden">{`${word}: ${left === 1 ? 'queda' : 'quedan'} ${left} de ${max}`}</span>
      <span aria-hidden="true">{word}</span>
      <LimitCounter used={used} max={max} />
    </p>
  );
}
