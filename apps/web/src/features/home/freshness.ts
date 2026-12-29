import type {
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import type { PendingEgg } from '@caromagotchi/contracts/collection';

/** A Carogotchi with the instant of the answer that brought it. */
type SeenCarogotchi = CarogotchiView & { readonly serverNow: number };

/** The newest that the server has said about the Carogotchis of one Member. */
export interface Known {
  readonly serverNow: number;
  readonly canAdopt: boolean;
  readonly carogotchis: readonly SeenCarogotchi[];
  /** How many can be at home. Only a list says it. */
  readonly homeMax?: number;
  /** The eggs that wait, of the newest list, from the oldest. Only a list says them. */
  readonly pendingEggs?: readonly PendingEgg[];
  /** The `serverNow` of that list. */
  readonly listedAt?: number;
  /** Grants brought home from this page: a list read before does not bring them back. */
  readonly claimed?: readonly string[];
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
      pendingEggs: known?.pendingEggs,
      listedAt: known?.listedAt,
      claimed: known?.claimed,
      carogotchis: isKnown
        ? before.map((seen) => (seen.id === next.id ? next : seen))
        : [...before, next],
    };
  }

  // A list read before one of them was born does not know it.
  const missing = before.filter(
    (seen) => seen.serverNow > serverNow && !answer.carogotchis.some(({ id }) => id === seen.id),
  );
  const claimed = known?.claimed ?? [];
  const isNewest = serverNow >= (known?.listedAt ?? serverNow);
  return {
    serverNow: latest,
    pendingEggs: isNewest
      ? answer.pendingEggs.filter(({ grantId }) => !claimed.includes(grantId))
      : known?.pendingEggs,
    listedAt: isNewest ? serverNow : known?.listedAt,
    claimed: known?.claimed,
    canAdopt: known && serverNow < known.serverNow ? known.canAdopt : answer.canAdopt,
    carogotchis: [...answer.carogotchis.map(newest), ...missing],
    homeMax: answer.homeMax,
  };
}

/** After an accepted `claim`: that egg waits no more and the new one is at home. */
export function keepClaimed(
  known: Known | undefined,
  grantId: string,
  answer: CarogotchiResponse,
): Known {
  const next = keepNewest(known, answer);
  return {
    ...next,
    pendingEggs: next.pendingEggs?.filter((egg) => egg.grantId !== grantId),
    claimed: [...(next.claimed ?? []), grantId],
  };
}
