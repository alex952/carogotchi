/** How the page gets its service worker. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import { apiRefresh } from './api-client';
import { freeze } from './reload-gate';

/** The page waits this long to know that the server is there, and no more. */
const SERVER_MS = 4000;
/** And this long for the new page. The worker gives its copy at 4 s, if it has one. */
const NEW_PAGE_MS = 8000;

/** Whether the page is about to reload: nothing opens by itself over Casa until this is known. */
let reloading: Promise<boolean> = Promise.resolve(false);
export const isReloading = (): Promise<boolean> => reloading;

/**
 * Whether the API answers now: `navigator.onLine` is also true on a network without internet. The worker
 * never answers for `/api`, and without the API the new page could not show Casa either.
 */
async function isServerThere(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), SERVER_MS);
  });
  const answers = apiRefresh('/api/health').then(
    () => true,
    () => false,
  );
  const isThere = await Promise.race([answers, tooLong]);
  clearTimeout(timer);
  return isThere;
}

/** Whether the person has done anything since. */
function watchTouches(): () => boolean {
  const events = ['pointerdown', 'keydown'];
  let touched = false;
  const touch = () => {
    touched = true;
  };
  for (const type of events) window.addEventListener(type, touch, { capture: true });
  return () => {
    for (const type of events) window.removeEventListener(type, touch, { capture: true });
    return touched;
  };
}

/**
 * Registers `/sw.js` once the page has loaded, only in the built output. Each time that the page is seen
 * again it looks for a new version or, if one has taken over and `canReload` allows it, reloads.
 */
export function registerServiceWorker(canReload: () => boolean): void {
  // Absent in some private windows and out of a secure context.
  const container: ServiceWorkerContainer | undefined = navigator.serviceWorker;
  if (!import.meta.env.PROD || !container) return;
  let controller = container.controller;
  let hasChanged = false;
  let isAsking = false;
  // Nothing, for as long as the page is open, if the browser refuses or answers without one.
  let registration: ServiceWorkerRegistration | undefined;

  container.addEventListener('controllerchange', () => {
    // The first one of a page that had none is not another version.
    if (controller && controller !== container.controller) hasChanged = true;
    controller = container.controller;
  });

  /** Gives whether it reloads. If not, the next return tries again. */
  const changeVersion = async (): Promise<boolean> => {
    const hasTouched = watchTouches();
    const isThere = await isServerThere();
    // A touch that has begun would be lost, and what it does may not have been saved yet.
    if (hasTouched() || !isThere || !canReload()) return false;
    // Once for each version, also if the page is hidden and seen again while it reloads.
    hasChanged = false;
    const thaw = freeze();
    location.reload();
    setTimeout(() => {
      // A page that came later would take what is typed from now on.
      window.stop();
      thaw();
      hasChanged = true;
    }, NEW_PAGE_MS);
    return true;
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || isAsking) return;
    if (hasChanged && canReload()) {
      isAsking = true;
      reloading = changeVersion().finally(() => {
        isAsking = false;
      });
      return;
    }
    // Without connection it fails: the next time that the person comes back it looks again.
    registration?.update().catch(() => {});
  });

  const register = async () => {
    try {
      registration = await container.register('/sw.js');
      // A forced reload passes by the worker that there is: the next one is another version all the same.
      controller ??= registration?.active ?? null;
    } catch {
      // Without it the game is the same, and nobody is told (R486, R523).
    }
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
