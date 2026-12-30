interface LimitRowProps {
  readonly kind: 'help' | 'gift' | 'emote';
  readonly word: string;
  readonly used: number;
  readonly max: number;
}

/** `limit-counter`: a square for each use of the day, the ones that are left first. */
export function LimitRow({ kind, word, used, max }: LimitRowProps) {
  const left = Math.max(0, max - used);
  return (
    <p class="limit-row" data-limit={kind}>
      <span class="visually-hidden">{`${word}: ${left === 1 ? 'queda' : 'quedan'} ${left} de ${max}`}</span>
      <span aria-hidden="true">{word}</span>
      <span class="limit-counter" aria-hidden="true">
        {Array.from({ length: max }, (_, index) => (
          <span key={index} class="limit-square" data-full={index < left ? 'true' : 'false'} />
        ))}
      </span>
    </p>
  );
}
