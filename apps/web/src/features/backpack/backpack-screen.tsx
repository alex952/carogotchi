import type { Me } from '@caromagotchi/contracts/auth';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import type { Tab } from '../../app/shell';

export interface BackpackScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last known of this Member, to show it at once. */
  readonly known: ItemsResponse | undefined;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onKnown: (answer: ItemsResponse) => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** «Ir a Casa». */
  readonly onHome: () => void;
  /** What back closes before it leaves the backpack: the sheet of an item. */
  readonly onCover: (close: (() => void) | undefined) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** «Mochila» */
export function BackpackScreen(_props: BackpackScreenProps): never {
  throw new Error('not implemented');
}
