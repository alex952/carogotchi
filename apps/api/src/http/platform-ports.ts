export interface AppConfig {
  readonly publicOrigin: string;
}

export interface RateLimiter {
  limit(key: string): Promise<{ success: boolean }>;
}
