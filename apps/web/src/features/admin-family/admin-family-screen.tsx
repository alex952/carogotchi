import type { Me } from '@caromagotchi/contracts/auth';
import { BackRow } from '../../app/button';
import { Screen } from '../../app/screen';

interface AdminFamilyScreenProps {
  readonly me: Me;
  /** Whether leaving has to wait for an answer. */
  readonly onHold: (held: boolean) => void;
  /** What back closes before it leaves the screen, while there is something. */
  readonly onCover: (close: (() => void) | undefined) => void;
  readonly onBack: () => void;
  /** The server answered `forbidden`: this person does not administer the Family. */
  readonly onForbidden: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
  /** The fifth wrong PIN in a row closed the session. */
  readonly onLockedOut: () => void;
}

/** Placeholder of the contracts of story 1.3. */
export function AdminFamilyScreen({ onBack }: AdminFamilyScreenProps) {
  return (
    <Screen title="Mi Familia" before={<BackRow onClick={onBack} />}>
      {null}
    </Screen>
  );
}
