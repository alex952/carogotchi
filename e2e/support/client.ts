import type { BrowserContext } from '@playwright/test';

/**
 * Gives this browser an invented address of its own. All local browsers share one, and together the
 * tests redeem and log in more than 60 times a minute (E01-REQ-33). Only the local Worker accepts
 * the header: Cloudflare sets it itself, so a deployed environment sees the real address.
 */
export async function useOwnAddress(context: BrowserContext, baseURL: string): Promise<void> {
  if (new URL(baseURL).hostname !== 'localhost') return;
  const suffix = crypto.randomUUID().slice(0, 4);
  await context.setExtraHTTPHeaders({ 'CF-Connecting-IP': `2001:db8:${suffix}::1` });
}
