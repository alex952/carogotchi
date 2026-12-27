import { useState } from 'preact/hooks';
import { BackButton, Button } from '../../app/button';
import { ErrorCard, WarningCard } from '../../app/notice';
import { type ProfileDraft, ProfileForm } from '../../app/profile-form';
import { Screen } from '../../app/screen';
import { useSettled } from '../../app/use-settled';

/** Why the server did not create the profile. */
export type ProfileRefusal =
  | 'name_taken'
  | 'family_full'
  /** Either of the two after an answer that was lost: that request may have created it. */
  | 'maybe_created';

interface NewProfileScreenProps {
  /** What was written before, for whoever comes back from the PIN. */
  readonly draft?: ProfileDraft;
  /** Why the server refused that draft. */
  readonly refusal?: ProfileRefusal;
  readonly onBack: () => void;
  /** On to the choice of a PIN. */
  readonly onReady: (draft: ProfileDraft) => void;
  /** To the list of profiles, read again. */
  readonly onProfiles: () => void;
}

export function NewProfileScreen({
  draft = { displayName: '', avatarId: 'avatar-1' },
  refusal,
  onBack,
  onReady,
  onProfiles,
}: NewProfileScreenProps) {
  const [edited, setEdited] = useState(false);
  const settled = useSettled();
  const shown = edited ? undefined : refusal;
  return (
    <Screen
      title="Soy nuevo"
      before={
        <div class="row">
          <BackButton onClick={onBack} />
        </div>
      }
    >
      <ProfileForm
        initial={draft}
        avatarLabel="Elige tu dibujo"
        submitLabel="Seguir"
        nameRefused={shown === 'name_taken'}
        notice={settled && shown && <RefusalCard refusal={shown} />}
        onEdit={() => setEdited(true)}
        onSubmit={onReady}
      />
      {shown === 'maybe_created' && <Button onClick={onProfiles}>Elegir perfil</Button>}
    </Screen>
  );
}

function RefusalCard({ refusal }: { readonly refusal: ProfileRefusal }) {
  switch (refusal) {
    case 'name_taken':
      return <ErrorCard>Ese nombre ya está</ErrorCard>;
    case 'family_full':
      return <WarningCard>La familia está completa</WarningCard>;
    case 'maybe_created':
      return <WarningCard>Puede que ya estés. Busca tu nombre.</WarningCard>;
  }
}
