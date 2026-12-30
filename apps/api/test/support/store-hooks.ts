/** Places something between the read of a command and its batch (design, "Costuras de prueba"). */
import { testEnv } from './env';
import { createD1Store, type Store } from './seams';

/**
 * Hooks run around the batches that carry guards, so the guard-less batch that renews the
 * session and the pass (step 7 of "Orden de una petición") only triggers `renewed`.
 */
export function hookedStore(hooks: {
  /**
   * Once, after the batch without guards that renews the session and the pass: the request is
   * already authorised and its command has not read anything yet.
   */
  renewed?: () => Promise<unknown>;
  /** Once, after the first look for a receipt: the command goes on as if there were none. */
  looked?: () => Promise<unknown>;
  /** Once, after the first query that reads Carogotchis: a `GET` has no batch of its own. */
  read?: () => Promise<unknown>;
  before?: () => Promise<unknown>;
  after?: () => Promise<unknown>;
  /** `false` runs the hooks on every attempt. */
  once?: boolean;
}) {
  const real = createD1Store(testEnv.DB);
  const { once = true } = hooks;
  let guarded = 0;
  let renewals = 0;
  let looks = 0;
  let reads = 0;
  const store: Store = {
    ping: (() => real.ping()) as Store['ping'],
    query: (async (...args: Parameters<Store['query']>) => {
      const found = await real.query(...args);
      if (/\bFROM command_receipts\b/.test(args[0])) {
        looks += 1;
        if (looks === 1) await hooks.looked?.();
      }
      if (/\b(FROM|JOIN)\s+carogotchis\b/i.test(args[0])) {
        reads += 1;
        if (reads === 1) await hooks.read?.();
      }
      return found;
    }) as Store['query'],
    commitBatch: (async (...args: Parameters<Store['commitBatch']>) => {
      const run = args[0].guards.length > 0 && (!once || guarded === 0);
      if (args[0].guards.length > 0) guarded += 1;
      if (run) await hooks.before?.();
      try {
        return await real.commitBatch(...args);
      } finally {
        if (run) await hooks.after?.();
        if (args[0].guards.length === 0) {
          renewals += 1;
          if (renewals === 1) await hooks.renewed?.();
        }
      }
    }) as Store['commitBatch'],
  };
  return { store, guardedBatches: () => guarded };
}
