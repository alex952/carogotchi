import type { ComponentChildren } from 'preact';
import { BackRow } from './button';
import { WarningIcon } from './icon';
import { Screen } from './screen';

interface SeenOnceScreenProps {
  /** What it is of. */
  readonly title: string;
  readonly secret: string;
  readonly children?: ComponentChildren;
  readonly onClose: () => void;
}

/** The only time that a code or a temporary PIN is seen. Nothing keeps it once this closes. */
export function SeenOnceScreen({ title, secret, children, onClose }: SeenOnceScreenProps) {
  return (
    <Screen title={title} before={<BackRow onClick={onClose} />}>
      <div class="card stack">
        <p class="seen-once">{secret}</p>
        <p>
          <WarningIcon />
          Solo se ve ahora
        </p>
      </div>
      {children}
    </Screen>
  );
}
