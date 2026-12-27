import type { CreateProfileRequest } from '@caromagotchi/contracts/auth';
import { Screen } from '../../app/screen';

/** What «Soy nuevo» asks for before the PIN. In memory only. */
export type ProfileDraft = Omit<CreateProfileRequest, 'pin'>;

export interface NewProfileScreenProps {
  /** What was written before, for whoever comes back from the PIN. */
  readonly draft?: ProfileDraft;
  /** Why the server refused that draft. */
  readonly refusal?: 'name_taken' | 'family_full';
  readonly onBack: () => void;
  /** On to the choice of a PIN. */
  readonly onReady: (draft: ProfileDraft) => void;
}

/** Placeholder of the contracts of story 1.2. */
export function NewProfileScreen(_props: NewProfileScreenProps) {
  return <Screen title="Soy nuevo">{null}</Screen>;
}
