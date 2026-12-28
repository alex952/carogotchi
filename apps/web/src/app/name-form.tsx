import type { ComponentChildren, RefObject, TargetedSubmitEvent } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import type { ZodType } from 'zod';
import { Button } from './button';
import { ErrorCard, Notice } from './notice';

interface NameFormProps {
  /** Where the name is written, for whoever gives it the focus. */
  readonly field?: RefObject<HTMLInputElement | null>;
  readonly label: string;
  /** The rule of the name. What it returns is what the server stores. */
  readonly schema: ZodType<string>;
  readonly initial?: string;
  readonly submitLabel: string;
  readonly disabled?: boolean;
  /** What the server says about the name that was sent, or about sending it. */
  readonly notice?: ComponentChildren;
  /** The name is what the notice is about. */
  readonly nameRefused?: boolean;
  /** Between the name and the button. */
  readonly children?: ComponentChildren;
  /** The name changed, or is sent again: what was said is over. */
  readonly onEdit: () => void;
  /** With a valid name, normalised. */
  readonly onSubmit: (name: string) => void;
}

export function NameForm({
  field: given,
  label,
  schema,
  initial = '',
  submitLabel,
  disabled = false,
  notice,
  nameRefused = false,
  children,
  onEdit,
  onSubmit,
}: NameFormProps) {
  const [name, setName] = useState(initial);
  /** Names refused here, one after another: each one brings its message into view. */
  const [refusals, setRefusals] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const own = useRef<HTMLInputElement>(null);
  const field = given ?? own;
  const id = useId();

  /** What comes after waiting is another message, which may take more room. */
  const said = notice && (disabled ? 'waiting' : 'answered');

  const edit = () => {
    setInvalid(false);
    onEdit();
  };

  const submit = (event: TargetedSubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || !navigator.onLine) return;
    edit();
    const parsed = schema.safeParse(name);
    if (!parsed.success) {
      setInvalid(true);
      setRefusals((count) => count + 1);
      return field.current?.focus();
    }
    setName(parsed.data);
    onSubmit(parsed.data);
  };

  return (
    <form class="stack" onSubmit={submit}>
      <div class="stack name-form-body">
        <label class="title" for={`${id}-name`}>
          {label}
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
          <Notice reveal={invalid ? `invalid ${refusals}` : said || false}>
            {invalid ? <ErrorCard>Ese nombre no vale</ErrorCard> : notice}
          </Notice>
        </div>
        {children}
      </div>
      <Button type="submit" variant="primary" disabled={disabled}>
        {submitLabel}
      </Button>
    </form>
  );
}
