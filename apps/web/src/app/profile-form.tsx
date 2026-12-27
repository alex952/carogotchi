import type { CreateProfileRequest } from '@caromagotchi/contracts/auth';
import { type AvatarId, avatarIdSchema, displayNameSchema } from '@caromagotchi/contracts/clan';
import type { ComponentChildren, TargetedSubmitEvent } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { Avatar } from './avatar';
import { Button } from './button';
import { ErrorCard, Notice } from './notice';

/** The name and the avatar of a person. In memory only. */
export type ProfileDraft = Omit<CreateProfileRequest, 'pin'>;

interface ProfileFormProps {
  readonly initial: Partial<ProfileDraft>;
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
  avatarLabel,
  submitLabel,
  disabled = false,
  notice,
  nameRefused = false,
  onEdit,
  onSubmit,
}: ProfileFormProps) {
  const [name, setName] = useState(initial.displayName ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId>(initial.avatarId ?? 'avatar-1');
  /** Names refused here, one after another: each one brings its message into view. */
  const [refusals, setRefusals] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();

  const edit = () => {
    setInvalid(false);
    onEdit();
  };

  const submit = (event: TargetedSubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || !navigator.onLine) return;
    edit();
    const parsed = displayNameSchema.safeParse(name);
    if (!parsed.success) {
      setInvalid(true);
      setRefusals((count) => count + 1);
      return field.current?.focus();
    }
    setName(parsed.data);
    onSubmit({ displayName: parsed.data, avatarId });
  };

  return (
    <form class="stack" onSubmit={submit}>
      <label class="title" for={`${id}-name`}>
        Tu nombre
      </label>
      <input
        ref={field}
        id={`${id}-name`}
        class="field field-name"
        type="text"
        // A longer one is told that it is not valid, instead of being cut.
        maxLength={64}
        dir="auto"
        autocomplete="off"
        autocapitalize="words"
        spellcheck={false}
        aria-invalid={invalid || nameRefused}
        aria-describedby={`${id}-notice`}
        value={name}
        onInput={(event) => {
          setName(event.currentTarget.value);
          edit();
        }}
      />
      <div id={`${id}-notice`}>
        <Notice reveal={invalid ? `invalid ${refusals}` : !!notice && 'notice'}>
          {invalid ? <ErrorCard>Ese nombre no vale</ErrorCard> : notice}
        </Notice>
      </div>
      <fieldset class="choices">
        <legend class="title">{avatarLabel}</legend>
        {avatarIdSchema.options.map((option, index) => (
          <label key={option} class="choice">
            <input
              class="choice-box"
              type="radio"
              name={`${id}-avatar`}
              aria-label={`Dibujo ${index + 1}`}
              checked={option === avatarId}
              onChange={() => {
                setAvatarId(option);
                edit();
              }}
            />
            <Avatar id={option} />
            <span class="choice-mark" aria-hidden="true">
              ✓
            </span>
          </label>
        ))}
      </fieldset>
      <Button type="submit" variant="primary" disabled={disabled}>
        {submitLabel}
      </Button>
    </form>
  );
}
