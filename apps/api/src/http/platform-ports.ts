export interface AppConfig {
  readonly publicOrigin: string;
  /** 32 bytes as 64 hexadecimal characters. */
  readonly authPepper: string;
  /** Absent except while the operator works: without it the operator routes do not exist. */
  readonly operatorToken?: string;
}

export interface RateLimiter {
  limit(key: string): Promise<{ success: boolean }>;
}

/** What the limit counts by. It holds an IP address, so it is never stored nor logged. */
export type ClientKey = (request: Request) => string;

/**
 * The chance of a request: an unsigned integer of 32 bits. Read once with the clock and kept in
 * every attempt, so that a retry draws the same.
 */
export interface Seed {
  next(): number;
}

/** Milliseconds UTC. A request reads it once and decides everything with that instant. */
export interface Clock {
  now(): number;
}
