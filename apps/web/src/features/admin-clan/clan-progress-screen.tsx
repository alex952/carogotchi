import type { MetricsResponse, MetricsWeek } from '@caromagotchi/contracts/metrics';
import { useEffect, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { BackRow, Button } from '../../app/button';
import { FailureToast, Notice, RetryButton, WarningCard } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { FOCUS_HOME } from '../../app/use-kept-focus';
import { readMetrics } from './admin-clan-api';

interface ClanProgressScreenProps {
  readonly onBack: () => void;
  /** The server answered `forbidden`: this person does not administer the Clan. */
  readonly onForbidden: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** «Cómo va el clan»: the figures of a closed week. It only reads what the person asks for. */
export function ClanProgressScreen({ onBack, onForbidden, onClosed }: ClanProgressScreenProps) {
  /** What was read last stays until another answer takes its place. */
  const [shown, setShown] = useState<MetricsResponse>();
  const { busy, slow, failed, error, run, retry } = useAction();

  /** Without `week`, the latest closed one. */
  const read = (week?: number) =>
    run(async (signal) => {
      try {
        const found = await readMetrics(week);
        if (!signal.aborted) setShown(found);
      } catch (refusal) {
        if (signal.aborted) return;
        if (isApiError(refusal, 'unauthenticated')) return onClosed(refusal);
        if (isApiError(refusal, 'forbidden')) return onForbidden();
        throw refusal;
      }
    });

  // Once: only the person asks for another week.
  useEffect(() => {
    read();
  }, []);

  const closed = shown && shown.week !== null ? shown : undefined;

  return (
    <Screen title="Cómo va el clan" before={<BackRow onClick={onBack} />}>
      {/* Always on the page, so that a screen reader says each new week. */}
      <div role="status" tabIndex={-1} {...FOCUS_HOME}>
        {closed && <h2 class="title">Semana {closed.week}</h2>}
        {shown && !closed && <p>Aún no hay semanas cerradas</p>}
      </div>
      {closed && (
        <div class="row">
          <Button disabled={busy || closed.week === 1} onClick={() => read(closed.week - 1)}>
            Anterior
          </Button>
          <Button
            disabled={busy || closed.week >= closed.latestClosedWeek}
            onClick={() => read(closed.week + 1)}
          >
            Siguiente
          </Button>
        </div>
      )}
      <Notice reveal={failed && 'failed'}>
        {failed && <FailureToast error={error} />}
        {busy && <p>Un momento…</p>}
      </Notice>
      {(failed || slow) && <RetryButton onRetry={retry} />}
      {closed && <Figures {...closed} />}
    </Screen>
  );
}

function Figures({ okr1, okr2, counters }: MetricsWeek) {
  return (
    <>
      <div class="card stack">
        <p class="figure">
          <span>Familias activas:</span>{' '}
          <span class="figure-count">
            {okr1.activeFamilies} de {okr1.families}
          </span>
        </p>
        <p class="figure">
          <span>
            Cuidan <b>3</b> días o más:
          </span>{' '}
          <span class="figure-count">
            {okr2.constantMembers} de {okr2.members}
          </span>
        </p>
      </div>
      {counters.okr1SingleMemberFamilies.alarm && (
        <WarningCard>Ojo: una sola persona mueve a muchas familias</WarningCard>
      )}
      {counters.okr2LongSick.alarm && <WarningCard>Ojo: muchos llevan días malitos</WarningCard>}
    </>
  );
}
