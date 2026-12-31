import { dayLabel, SICK_TYPE, type WallEntry } from '@caromagotchi/contracts/wall';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Sprite } from '../../scene/sprite';
import { WallIcon } from './wall-icon';
import { heardAs, type Told } from './wall-text';

interface WallItemProps {
  readonly entry: WallEntry;
  readonly told: Told;
  /** The Clan day of the last answer. */
  readonly today: string;
  /** Opens the visit of its Carogotchi. */
  readonly onVisit: () => void;
}

/**
 * An entry of the Muro. One that can be visited is a single button; in a sickness that button is seen as
 * «Visitar» and takes the touch of the whole entry. One that cannot has neither a button nor a shadow.
 */
export function WallItem({ entry, told, today, onVisit }: WallItemProps) {
  const { id, type, visitable, carogotchi } = entry;
  const day = dayLabel(entry.clanDay, today);
  const isSick = type === SICK_TYPE;
  const who = entry.actor ?? entry.owner;
  const content = (
    <>
      <span class="wall-who" aria-hidden="true">
        {who && (
          <span class="wall-avatar" data-avatar={who.avatarId}>
            <Avatar id={who.avatarId} />
          </span>
        )}
        <WallIcon name={told.icon} />
      </span>
      <span class="wall-told">
        <span class="wall-words">
          <span class="wall-sentence">{told.sentence}</span>
          {told.emote && <span class="visually-hidden">{`: ${told.emote}`}</span>}
          <span class="wall-day" data-day>
            {day}
          </span>
          {visitable && isSick && (
            <Button
              variant="primary"
              class="wall-visit"
              worksOffline
              label={`Visitar a ${carogotchi?.name}`}
              onClick={onVisit}
            >
              Visitar
            </Button>
          )}
        </span>
        <span class="wall-pet" aria-hidden="true">
          <Sprite
            species={told.species}
            stage={told.stage}
            animation={told.stage === 'egg' ? 'wobble' : 'idle'}
            scale={2}
            still
          />
        </span>
      </span>
    </>
  );
  return (
    <li class="wall-entry" data-entry={id} data-type={type}>
      {visitable && !isSick ? (
        <Button class="wall-card" worksOffline label={heardAs(told, day)} onClick={onVisit}>
          {content}
        </Button>
      ) : (
        <div class={visitable ? 'wall-card' : 'wall-card wall-flat'}>{content}</div>
      )}
    </li>
  );
}
