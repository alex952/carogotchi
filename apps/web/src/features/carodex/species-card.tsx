import type { FamilyCarodex } from '@caromagotchi/contracts/collection';
import { useId } from 'preact/hooks';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Sprite } from '../../scene/sprite';
import {
  AVATARS_IN_CARD,
  BORN_OF_FRIENDSHIP,
  cardName,
  type Species,
  signOf,
  whoHasIt,
} from './catalogue';
import { RaritySigns } from './rarity-signs';

/** Who of the Family has a Species. */
export type Holders = FamilyCarodex['species'][number]['members'];

interface SpeciesCardProps {
  readonly species: Species;
  readonly discovered: boolean;
  /** Only in «Familia». */
  readonly holders?: Holders;
  readonly onTouch: (card: HTMLButtonElement) => void;
}

/** The whole card is one button. */
export function SpeciesCard({ species, discovered, holders, onTouch }: SpeciesCardProps) {
  const descriptionId = useId();
  const ofFriendship = !discovered && species.origin === 'friendship';
  return (
    <Button
      class="species-card"
      worksOffline
      focusHome
      label={cardName(species, discovered)}
      describedBy={holders || ofFriendship ? descriptionId : undefined}
      onClick={onTouch}
    >
      <span class="species-drawing">
        <Sprite
          species={species.id}
          stage="baby"
          animation="idle"
          scale={3}
          silhouette={!discovered}
          still
        />
      </span>
      <span class="title species-name">{discovered ? species.name : '?'}</span>
      <RaritySigns sign={signOf(species)} />
      {ofFriendship && (
        <span id={descriptionId} class="species-born">
          {BORN_OF_FRIENDSHIP}
        </span>
      )}
      {holders && (
        <>
          <span class="species-holders" aria-hidden="true">
            {holders.slice(0, AVATARS_IN_CARD).map(({ id, avatarId }) => (
              <Avatar key={id} id={avatarId} />
            ))}
            {holders.length > AVATARS_IN_CARD && (
              <span class="species-more">{`+${holders.length - AVATARS_IN_CARD}`}</span>
            )}
          </span>
          <span id={descriptionId} class="visually-hidden">
            {whoHasIt(holders.map(({ displayName }) => displayName))}
          </span>
        </>
      )}
    </Button>
  );
}
