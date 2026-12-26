/**
 * A browser has one session (AD-14), and any of its tabs can replace it. The tabs tell each other
 * when they may have done so. In memory only: nothing about the session is stored.
 */
const tabs = new BroadcastChannel('session');

let changesElsewhere = 0;
tabs.addEventListener('message', () => {
  changesElsewhere += 1;
});

let confirmedAt: number | undefined;

/** Runs a request that can close or replace the session, also if its answer is lost. */
export async function changeSession<Result>(send: () => Promise<Result>): Promise<Result> {
  tabs.postMessage('changing');
  try {
    return await send();
  } finally {
    tabs.postMessage('changed');
  }
}

/** Runs a request whose answer says whose session it is. */
export async function confirmSession<Result>(ask: () => Promise<Result>): Promise<Result> {
  const before = changesElsewhere;
  const result = await ask();
  confirmedAt = before;
  return result;
}

/** Whether the session of the browser is surely the one that this tab last confirmed. */
export const isSessionConfirmed = (): boolean => confirmedAt === changesElsewhere;
