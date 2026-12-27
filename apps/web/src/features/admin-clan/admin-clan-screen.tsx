import type { Me } from '@caromagotchi/contracts/auth';
import { Screen } from '../../app/screen';

export interface AdminClanScreenProps {
  readonly me: Me;
  /** Whether leaving has to wait for the answer to a PIN. */
  readonly onHold: (held: boolean) => void;
  readonly onBack: () => void;
  /** The Clan has another name: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
  /** The server answered `forbidden`: this person does not administer the Clan. */
  readonly onForbidden: () => void;
  /** The session is over, also because this person closed those of their own Family. */
  readonly onClosed: (error: unknown) => void;
}

/** Placeholder of the contracts of story 1.2. Its title is the name of the Clan (E01-REQ-164). */
export function AdminClanScreen({ me }: AdminClanScreenProps) {
  return <Screen title={me.clanName}>{null}</Screen>;
}
