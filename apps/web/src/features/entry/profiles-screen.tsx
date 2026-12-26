import type { Profile } from '@caromagotchi/contracts/auth';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';

interface ProfilesScreenProps {
  readonly profiles: readonly Profile[];
  readonly onPick: (profile: Profile) => void;
}

export function ProfilesScreen({ profiles, onPick }: ProfilesScreenProps) {
  return (
    <Screen title="Elegir perfil">
      <ul class="profiles">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <Button variant="profile" onClick={() => onPick(profile)}>
              <Avatar id={profile.avatarId} />
              <span class="title">{profile.displayName}</span>
            </Button>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
