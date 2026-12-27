import type { LoginRequest, Me, Profile } from '@caromagotchi/contracts/auth';
import { Avatar } from '../../app/avatar';
import { WarningCard } from '../../app/notice';
import { PinEntry } from './pin-entry';

interface PinScreenProps {
  readonly profile: Profile;
  /** The person is here because the session expired, and has not been told anything else since. */
  readonly expired: boolean;
  /** An attempt is over, or the person leaves: the expired session is no longer news. */
  readonly onMovedOn: () => void;
  readonly login: (request: LoginRequest, signal: AbortSignal) => Promise<Me>;
  /** Whether leaving has to wait for the login. */
  readonly onHold: (held: boolean) => void;
  readonly onBack: () => void;
  readonly onEntered: (me: Me) => void;
  /** The pass or the profile is gone. */
  readonly onRejected: () => void;
}

export function PinScreen({ profile, expired, login, onEntered, ...rest }: PinScreenProps) {
  return (
    <PinEntry
      {...rest}
      title="Escribe tu PIN"
      whose={
        <>
          <Avatar id={profile.avatarId} />
          <span class="title">{profile.displayName}</span>
        </>
      }
      news={expired && <WarningCard>Ha pasado mucho tiempo. Escribe tu PIN otra vez</WarningCard>}
      send={(pin, signal) => login({ memberId: profile.id, pin }, signal)}
      onAccepted={onEntered}
      rejections={['unauthenticated', 'not_found']}
    />
  );
}
