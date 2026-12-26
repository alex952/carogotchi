import type { RateLimiter } from './seams';

/**
 * Allows everything until `allow` is false; `refused` holds the keys refused meanwhile. `keys` holds
 * what each call was counted by.
 */
export class FakeLimiter implements RateLimiter {
  allow = true;
  readonly refused = new Set<string>();
  readonly keys: string[] = [];

  async limit(key: string) {
    this.keys.push(key);
    return { success: this.allow && !this.refused.has(key) };
  }
}
