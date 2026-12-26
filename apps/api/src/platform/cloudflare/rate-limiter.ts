import type { RateLimiter } from '../../http/platform-ports';

/** `wrangler.jsonc` holds the limit. Cloudflare counts per location and approximately. */
export const createRateLimiter = (binding: RateLimit): RateLimiter => ({
  limit: (key) => binding.limit({ key }),
});
