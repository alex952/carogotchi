import type { CreateProfileRequest } from '@caromagotchi/contracts/auth';
import { type AvatarId, avatarIdSchema, displayNameSchema } from '@caromagotchi/contracts/clan';
import type { ComponentChildren } from 'preact';
import { useId, useState } from 'preact/hooks';
import { Avatar } from './avatar';
import { NameForm } from './name-form';

/** The name and the avatar of a person. In memory only. */
export type ProfileDraft = Omit<CreateProfileRequest, 'pin'>;

interface ProfileFormProps {
  readonly initial: ProfileDraft;
  readonly nameLabel: string;
  readonly avatarLabel: string;
  readonly submitLabel: string;
  readonly disabled?: boolean;
  /** What the server says about the name that was sent, or about sending it. */
  readonly notice?: ComponentChildren;
  /** The name is what the notice is about. */
  readonly nameRefused?: boolean;
  /** Something changed: what was said is over. */
  readonly onEdit: () => void;
  /** With a valid name, normalised as the server stores it. */
  readonly onSubmit: (draft: ProfileDraft) => void;
}

export function ProfileForm({
  initial,
  nameLabel,
  avatarLabel,
  onEdit,
  onSubmit,
  ...form
}: ProfileFormProps) {
  const [avatarId, setAvatarId] = useState<AvatarId>(initial.avatarId);
  const group = useId();
  return (
    <NameForm
      {...form}
      label={nameLabel}
      schema={displayNameSchema}
      initial={initial.displayName}
      onEdit={onEdit}
      onSubmit={(displayName) => onSubmit({ displayName, avatarId })}
    >
      <fieldset class="choices">
        <legend class="title">{avatarLabel}</legend>
        {avatarIdSchema.options.map((option, index) => (
          <label key={option} class="choice">
            <input
              class="choice-box"
              type="radio"
              name={group}
              aria-label={`Dibujo ${index + 1}`}
              checked={option === avatarId}
              onChange={() => {
                setAvatarId(option);
                onEdit();
              }}
            />
            <Avatar id={option} />
            <span class="choice-mark" aria-hidden="true">
              ✓
            </span>
          </label>
        ))}
      </fieldset>
    </NameForm>
  );
}
