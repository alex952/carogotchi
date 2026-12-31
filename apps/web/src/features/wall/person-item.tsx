import type { PersonRow, WhileAwayResponse } from '@caromagotchi/contracts/wall';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import type { Message } from '../../app/toast-queue';
import { LimitCounter, Tomorrow } from '../visit/limit-row';
import { leftOf } from '../visit/limits';
import { WallIcon } from './wall-icon';
import { countedBy, countsText, replyLabel } from './while-away';

interface PersonItemProps {
  readonly person: PersonRow;
  /** The uses of today of whoever is here: the same in every row. */
  readonly emotes: WhileAwayResponse['emotes'];
  /** What was sent to them has no answer yet. */
  readonly sending: boolean;
  /** What is said of the last thing that was done here. */
  readonly message: Message | undefined;
  /** `to` is the Carogotchi that would get the Emote. */
  readonly onReply: (to: string, button: HTMLButtonElement) => void;
  /** What was sent to them has failed: what it threw, and «Reintentar». */
  readonly failure: { readonly error: unknown; readonly retry: () => void } | undefined;
}

/** What one person did while whoever is here was away, and «Responder» if there is somebody to send to. */
export function PersonItem({
  person,
  emotes,
  sending,
  message,
  onReply,
  failure,
}: PersonItemProps) {
  const { member, counts, replyTo } = person;
  const isSpent = leftOf(emotes) === 0;
  return (
    <li class="card stack" data-person={member.id}>
      <div class="away-person">
        <span class="wall-avatar" data-avatar={member.avatarId} aria-hidden="true">
          <Avatar id={member.avatarId} />
        </span>
        <div class="away-words">
          <p class="title away-name">{member.displayName}</p>
          <p class="away-counts">
            {countsText(counts).map(({ icon, text }) => {
              const [count, word] = text.split(' ');
              return (
                <span key={icon} class="away-count" data-count={countedBy(icon)}>
                  <WallIcon name={icon} />
                  <span>
                    <b>{count}</b> {word}
                  </span>
                </span>
              );
            })}
          </p>
        </div>
        {replyTo && (
          <Button
            class="away-reply"
            label={replyLabel(person, emotes)}
            pressed={sending}
            unavailable={isSpent}
            onClick={(button) => onReply(replyTo, button)}
          >
            <span>Responder</span>
            {isSpent ? <Tomorrow /> : <LimitCounter kind="emote" {...emotes} />}
          </Button>
        )}
      </div>
      <Notice compact withButton reveal={failure ? 'failed' : (message?.text ?? false)}>
        {failure ? <FailureToast error={failure.error} /> : message && <Toast message={message} />}
      </Notice>
      {failure && <RetryButton onRetry={failure.retry} />}
    </li>
  );
}
