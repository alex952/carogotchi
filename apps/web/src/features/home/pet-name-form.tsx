import { displayNameSchema } from '@caromagotchi/contracts/clan';
import type { RefObject } from 'preact';
import { NameForm } from '../../app/name-form';
import { DailyLimitToast, ErrorCard, FailureToast, RetryButton } from '../../app/notice';
import type { useAction } from '../../app/use-action';

/** What the server says of the name, or of sending it, that is not worth another try. */
export type NameRefusal = 'name' | 'limit';

interface PetNameFormProps {
  /** Where the name is written, for whoever gives it the focus. */
  readonly field?: RefObject<HTMLInputElement | null>;
  readonly initial?: string;
  readonly submitLabel: string;
  /** What sends the name. */
  readonly action: ReturnType<typeof useAction>;
  /** Nothing can be sent. */
  readonly disabled: boolean;
  /** «Un momento…» */
  readonly waiting: boolean;
  readonly refusal: NameRefusal | undefined;
  /** The name changed, or is sent again: the refusal is over. */
  readonly onEdit: () => void;
  readonly onSubmit: (name: string) => void;
}

/** The name of a Carogotchi, when it is born and later. */
export function PetNameForm({
  field,
  initial,
  submitLabel,
  action,
  disabled,
  waiting,
  refusal,
  onEdit,
  onSubmit,
}: PetNameFormProps) {
  return (
    <NameForm
      field={field}
      label="Nombre"
      schema={displayNameSchema}
      initial={initial}
      submitLabel={submitLabel}
      disabled={disabled}
      nameRefused={refusal === 'name'}
      notice={
        waiting ? (
          <p>Un momento…</p>
        ) : action.failed ? (
          <FailureToast error={action.error} />
        ) : refusal === 'name' ? (
          <ErrorCard>Ese nombre no vale</ErrorCard>
        ) : (
          refusal === 'limit' && <DailyLimitToast />
        )
      }
      onEdit={() => {
        action.dismiss();
        onEdit();
      }}
      onSubmit={onSubmit}
    >
      {action.failed && <RetryButton onRetry={action.retry} />}
    </NameForm>
  );
}
