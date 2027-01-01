/** How the page gets its service worker. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */

/**
 * Registers `/sw.js` once the page has loaded, only in the built output. Each time that the page is seen
 * again it looks for a new version or, if one has taken over and `canReload` allows it, reloads. STUB.
 */
export function registerServiceWorker(_canReload: () => boolean): void {}
