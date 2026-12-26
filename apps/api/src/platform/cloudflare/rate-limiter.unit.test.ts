import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { createRateLimiter } from './rate-limiter';

it('allows 60 calls in a minute for each key, and refuses the next', async () => {
  const limiter = createRateLimiter(env.ENTRY_LIMITER);
  let allowed = 0;
  // Two windows at most: the minute can change while the calls are made.
  while (allowed <= 120 && (await limiter.limit('one')).success) allowed += 1;

  expect(allowed).toBeGreaterThanOrEqual(60);
  expect(allowed).toBeLessThanOrEqual(120);
  expect(await limiter.limit('two')).toEqual({ success: true });
});
