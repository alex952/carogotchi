import type { Me } from '@caromagotchi/contracts/auth';
import { BackButton } from '../../app/button';
import { Screen } from '../../app/screen';

export interface AdminClanScreenProps {
  readonly me: Me;
  readonly onBack: () => void;
}

/** Placeholder until slice B of story 1.2. Its title is the name of the Clan (E01-REQ-164). */
export function AdminClanScreen({ me, onBack }: AdminClanScreenProps) {
  return (
    <Screen
      title={me.clanName}
      before={
        <div class="row">
          <BackButton onClick={onBack} />
        </div>
      }
    >
      {null}
    </Screen>
  );
}
