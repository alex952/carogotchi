import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import { FRIENDSHIP, HeartMeter } from './hearts';

/** The one with the most points and, of two alike, the first of the list. */
const bestOf = (friendships: readonly FriendshipSummary[]): FriendshipSummary | undefined =>
  friendships.reduce<FriendshipSummary | undefined>(
    (best, one) => (best && best.points >= one.points ? best : one),
    undefined,
  );

interface FriendshipCardProps {
  /** Those of whoever visits with the one that is visited. */
  readonly friendships: readonly FriendshipSummary[];
}

/** «Amistad»: the hearts of the best one, without saying whose it is. The meter says the word. */
export const FriendshipCard = ({ friendships }: FriendshipCardProps) => (
  <div class="card friendship-card">
    <span class="title" aria-hidden="true">
      {FRIENDSHIP}
    </span>
    <HeartMeter level={bestOf(friendships)?.level ?? 0} />
  </div>
);
