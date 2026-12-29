import { useId } from 'preact/hooks';
import { Avatar } from '../../app/avatar';
import { Sheet } from '../../app/sheet';
import type { Stage } from '../../scene/manifest';
import { Sprite } from '../../scene/sprite';
import { NOT_DISCOVERED, type Species, signOf } from './catalogue';
import { RaritySigns } from './rarity-signs';
import type { Holders } from './species-card';

const STAGES: readonly { readonly stage: Stage; readonly word: string }[] = [
  { stage: 'egg', word: 'Huevo' },
  { stage: 'baby', word: 'Cría' },
  { stage: 'adult', word: 'Adulto' },
];

interface SpeciesSheetProps {
  /** Its card. */
  readonly opener: HTMLElement | null;
  readonly species: Species;
  /** Whether the Member has it, as the segment on the screen says. */
  readonly has: boolean;
  /** How many the Member has, if «Mío» has said it (D-E05-60). */
  readonly owned: number | undefined;
  /** Only in «Familia». */
  readonly holders?: Holders;
  readonly onClose: () => void;
}

/** «Ficha de especie» */
export function SpeciesSheet({ opener, species, has, owned, holders, onClose }: SpeciesSheetProps) {
  const holdersId = useId();
  const line = has ? owned && `Tienes ${owned}` : NOT_DISCOVERED;
  return (
    <Sheet opener={opener} title={species.name} onClose={onClose}>
      <div class="sheet-body stack species-sheet">
        <div class="species-stages">
          {STAGES.map(({ stage, word }) => (
            <div key={stage} class="species-stage">
              <span role="img" aria-label={word}>
                <Sprite
                  species={species.id}
                  stage={stage}
                  animation={stage === 'egg' ? 'wobble' : 'idle'}
                  scale={3}
                  still
                />
              </span>
              <span aria-hidden="true">{word}</span>
            </div>
          ))}
        </div>
        <RaritySigns sign={signOf(species)} />
        {line && <p class="hint">{line}</p>}
        {holders && (
          <>
            <h3 id={holdersId} class="title">
              Quién la tiene
            </h3>
            <ul class="holder-list" aria-labelledby={holdersId}>
              {holders.map(({ id, displayName, avatarId }) => (
                <li key={id}>
                  <Avatar id={avatarId} />
                  <span>{displayName}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Sheet>
  );
}
