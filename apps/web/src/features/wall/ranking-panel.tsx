import type { RankingResponse } from '@caromagotchi/contracts/wall';
import { useEffect, useState } from 'preact/hooks';
import { OpeningNotice } from '../../app/notice';
import { useAction } from '../../app/use-action';
import type { useOwnRead } from '../../app/use-own-read';
import { useReturn } from '../../app/use-return';
import { latestRanking, weekTitle } from './ranking';
import { RankingItem } from './ranking-item';
import { readRanking, refreshRanking } from './wall-api';
import type { WallMemory } from './wall-list';

/** Those that fill a phone. */
const BOXES = 5;

interface RankingPanelProps {
  readonly memory: WallMemory;
  readonly read: ReturnType<typeof useOwnRead>;
}

/** The segment «Ranking». Nothing is read of the Muro while it is the one in view. */
export function RankingPanel({ memory, read }: RankingPanelProps) {
  const opening = useAction();
  // The answer is kept outside: this renders it again.
  const [, setAnswers] = useState(0);

  const keep = (answer: RankingResponse) => {
    memory.ranking = latestRanking(memory.ranking, answer);
    setAnswers((count) => count + 1);
  };

  useEffect(() => {
    opening.run(() => read(readRanking, keep));
  }, []);

  // Never on the minute: what is done today does not change it (R409). One that fails changes nothing.
  useReturn(() => {
    read(refreshRanking, keep).catch(() => {});
  });

  const { ranking } = memory;
  return (
    <>
      <OpeningNotice opening={opening} isEmpty={!ranking} />
      {!ranking && !opening.failed && (
        <div class="stack wall-list" aria-hidden="true">
          {Array.from({ length: BOXES }, (_, index) => (
            <div key={index} class="skeleton rank-box" />
          ))}
        </div>
      )}
      {ranking && <h2 class="title">{weekTitle(ranking)}</h2>}
      {ranking && ranking.families.length > 0 && (
        <>
          <ol class="list wall-list">
            {ranking.families.map((family) => (
              <RankingItem key={family.id} family={family} families={ranking.families} />
            ))}
          </ol>
          <div class="stack rank-foot">
            <p>Da igual ser muchos o pocos: cuenta jugar cada día</p>
            <p>Lo de hoy se cuenta mañana</p>
          </div>
        </>
      )}
      {ranking?.families.length === 0 && (
        <p class="rank-foot">Aún no hay días que contar. Mañana verás el ranking.</p>
      )}
    </>
  );
}
