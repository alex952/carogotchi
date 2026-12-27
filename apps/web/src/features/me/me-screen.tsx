import type { Me } from '@caromagotchi/contracts/auth';
import { Screen } from '../../app/screen';

export interface MeScreenProps {
  readonly me: Me;
  readonly onBack: () => void;
  /** The name or the avatar changed: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
  readonly onChangePin: () => void;
  /** To Clan (administración). Only the clan admin has the way there. */
  readonly onAdminClan: () => void;
  /** «Salir» closed the session. */
  readonly onLeft: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** Placeholder of the contracts of story 1.2. */
export function MeScreen(_props: MeScreenProps) {
  return <Screen title="Yo">{null}</Screen>;
}
