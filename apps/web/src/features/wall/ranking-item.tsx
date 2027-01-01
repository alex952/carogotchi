import type { RankingFamily } from '@caromagotchi/contracts/wall';
import { barHeard, rankHeard } from './ranking';

interface RankingItemProps {
  readonly family: RankingFamily;
  /** All of them, to tell whether another one shares its position. */
  readonly families: readonly RankingFamily[];
}

/**
 * A Family of the ranking. It is no button, and only one's own is marked: nothing tells the first one
 * nor the last one but the position (R407, R408).
 */
export function RankingItem({ family, families }: RankingItemProps) {
  const { id, name, own, score, position } = family;
  return (
    <li class={own ? 'card rank-card rank-own' : 'card rank-card'} data-family={id}>
      <span class="rank-position" data-position aria-hidden="true">
        {position}
      </span>
      <div class="rank-told">
        <p class="title rank-name" data-family-name>
          <span class="visually-hidden">{rankHeard(family).slice(0, -name.length)}</span>
          {name}
        </p>
        {own && <p class="rank-yours">tu familia</p>}
        <div class="rank-bar" role="img" aria-label={barHeard(family, families)} data-rank-bar>
          <div class="rank-fill" data-rank-fill style={{ width: `${score}%` }} />
        </div>
      </div>
    </li>
  );
}
