import type { RateLimiter } from './seams';

/** Allows everything until `allow` is false. `keys` holds what each call was counted by. */
export class FakeLimiter implements RateLimiter {
  allow = true;
  readonly keys: string[] = [];

  async limit(key: string) {
    this.keys.push(key);
    return { success: this.allow };
  }
}
