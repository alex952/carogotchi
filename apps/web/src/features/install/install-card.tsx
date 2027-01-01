import { useEffect, useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from '../../app/button';
import { useOnline } from '../../app/use-online';
import { isHalfSeen, type Span } from './install-state';

/** What can be seen of the page: under the band and over the bar of the tabs. */
const viewOfPage = (): Span => {
  const band = document.querySelector('.band')?.getBoundingClientRect();
  const bar = document.querySelector('.tab-bar')?.getBoundingClientRect();
  return {
    top: band?.bottom ?? 0,
    bottom: Math.min(bar?.top ?? window.innerHeight, window.innerHeight),
  };
};

export type OnCard = (isSeen: (() => boolean) | undefined) => void;

interface InstallCardProps {
  /** A sheet or a question is over the page. */
  readonly covered: boolean;
  /** Whether at least half of it has been in the view since Casa opened (D-E09-21). */
  readonly seen: { current: boolean };
  /** Gives how to ask for that while the card is there, and nothing once it is not. */
  readonly onCard: OnCard;
  readonly onSeeHow: () => void;
  readonly onNotNow: () => void;
}

/** «Pon el juego en tu pantalla», once in each device, as the last thing of Casa. */
export function InstallCard({ covered, seen, onCard, onSeeHow, onNotNow }: InstallCardProps) {
  const card = useRef<HTMLElement>(null);
  const titleId = useId();
  // The band moves the page and covers part of it: the card looks again.
  useOnline();
  const look = () => {
    if (covered || !card.current) return;
    if (isHalfSeen(card.current.getBoundingClientRect(), viewOfPage())) seen.current = true;
  };
  const latest = useRef(look);
  latest.current = look;
  // With each render, because what is over the card may have moved it.
  useLayoutEffect(look);
  useLayoutEffect(() => {
    onCard(() => {
      // A scroll that no event has told yet.
      latest.current();
      return seen.current;
    });
    return () => onCard(undefined);
  }, [onCard, seen]);
  useEffect(() => {
    const again = () => latest.current();
    window.addEventListener('scroll', again, { passive: true });
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('scroll', again);
      window.removeEventListener('resize', again);
    };
  }, []);
  return (
    <section ref={card} class="card stack" aria-labelledby={titleId}>
      <h2 id={titleId} class="title">
        Pon el juego en tu pantalla
      </h2>
      <div class="install-answers">
        <Button variant="primary" worksOffline onClick={onSeeHow}>
          Ver cómo
        </Button>
        <Button worksOffline onClick={onNotNow}>
          Ahora no
        </Button>
      </div>
    </section>
  );
}
