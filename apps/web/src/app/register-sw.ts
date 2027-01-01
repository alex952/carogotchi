/** How the page gets its service worker. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */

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
  // Nothing, for as long as the page is open, if the browser refuses or answers without one.
  let registration: ServiceWorkerRegistration | undefined;

  container.addEventListener('controllerchange', () => {
    // The first one of a page that had none is not another version.
    if (controller) hasChanged = true;
    controller = container.controller;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (hasChanged && canReload()) {
      // Once for each version, also if the page is hidden and seen again while it reloads.
      hasChanged = false;
      location.reload();
      return;
    }
    // Without connection it fails: the next time that the person comes back it looks again.
    registration?.update().catch(() => {});
  });

  const register = async () => {
    try {
      registration = await container.register('/sw.js');
    } catch {
      // Without it the game is the same, and nobody is told (R486, R523).
    }
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
