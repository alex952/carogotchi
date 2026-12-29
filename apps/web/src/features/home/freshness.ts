import type {
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';

/** A Carogotchi with the instant of the answer that brought it. */
type SeenCarogotchi = CarogotchiView & { readonly serverNow: number };

/** The newest that the server has said about the Carogotchis of one Member. */
export interface Known {
  readonly serverNow: number;
  readonly canAdopt: boolean;
  readonly carogotchis: readonly SeenCarogotchi[];
  /** How many can be at home. Only a list says it. */
  readonly homeMax?: number;
}

/**
 * What is known after an answer, of a read or of a command. Answers can arrive out of order, so for
 * each Carogotchi one with a lower `version`, or with the same and a lower `serverNow`, is dropped.
 */
export function keepNewest(
  known: Known | undefined,
  answer: MyCarogotchis | CarogotchiResponse,
): Known {
  const { serverNow } = answer;
  const before = known?.carogotchis ?? [];
  const newest = (view: CarogotchiView): SeenCarogotchi => {
    const seen = before.find(({ id }) => id === view.id);
    const isOlder =
      seen &&
      (view.version < seen.version ||
        (view.version === seen.version && serverNow < seen.serverNow));
    return isOlder ? seen : { ...view, serverNow };
  };
  const latest = Math.max(serverNow, known?.serverNow ?? serverNow);

  if ('carogotchi' in answer) {
    const next = newest(answer.carogotchi);
    const isKnown = before.some(({ id }) => id === next.id);
    return {
      serverNow: latest,
      canAdopt: false,
      homeMax: known?.homeMax,
      carogotchis: isKnown
        ? before.map((seen) => (seen.id === next.id ? next : seen))
        : [...before, next],
    };
  }

  // A list read before one of them was born does not know it.
  const missing = before.filter(
    (seen) => seen.serverNow > serverNow && !answer.carogotchis.some(({ id }) => id === seen.id),
  );
  return {
    serverNow: latest,
    canAdopt: known && serverNow < known.serverNow ? known.canAdopt : answer.canAdopt,
    carogotchis: [...answer.carogotchis.map(newest), ...missing],
    homeMax: answer.homeMax,
  };
}
