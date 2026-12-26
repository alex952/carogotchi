import { z } from 'zod';
import type { AppConfig } from '../../http/platform-ports';

const environment = z.object({
  PUBLIC_ORIGIN: z
    .url({ protocol: /^https?$/, abort: true })
    .refine((value) => new URL(value).origin === value, 'must be an origin, without a path'),
});

export function loadAppConfig(env: unknown): AppConfig {
  const { PUBLIC_ORIGIN } = environment.parse(env);
  return { publicOrigin: PUBLIC_ORIGIN };
}
