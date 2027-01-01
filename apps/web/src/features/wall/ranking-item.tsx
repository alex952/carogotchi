import type { RankingFamily } from '@caromagotchi/contracts/wall';
import { barHeard, hasPositions, rankHeard } from './ranking';

interface RankingItemProps {
  readonly family: RankingFamily;
  /** All of them, to tell whether there are positions and whether another one shares its own. */
  readonly families: readonly RankingFamily[];
}

/**
 * A Family of the ranking. It is no button, and only one's own is marked: nothing tells the first one
 * nor the last one but the position (R407, R408).
 */
export function RankingItem({ family, families }: RankingItemProps) {
  const { id, name, own, score, position } = family;
  const isPlaced = hasPositions(families);
  const heard = rankHeard(isPlaced ? family : { name });
  // Without a position an empty bar has nothing to say (R432).
  const bar = isPlaced
    ? ({ role: 'img', 'aria-label': barHeard(family, families) } as const)
    : ({ 'aria-hidden': true } as const);
  return (
    <li class={own ? 'card rank-card rank-own' : 'card rank-card'} data-family={id}>
      {isPlaced && (
        <span class="rank-position" data-position aria-hidden="true">
          {position}
        </span>
      )}
      <div class="rank-told">
        <p class="title rank-name" data-family-name>
          <span class="visually-hidden">{heard.slice(0, -name.length)}</span>
          {name}
        </p>
        {own && <p class="rank-yours">tu familia</p>}
        <div class="rank-bar" {...bar} data-rank-bar>
          <div class="rank-fill" data-rank-fill style={{ width: `${score}%` }} />
        </div>
      </div>
    </li>
  );
}
