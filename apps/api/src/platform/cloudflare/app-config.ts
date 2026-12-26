import { z } from 'zod';
import type { AppConfig } from '../../http/platform-ports';

/** 256 random bits, as `openssl rand -hex 32` prints them. */
const secret = z.string().regex(/^[0-9a-f]{64}$/i, 'must be 64 hexadecimal characters');

const environment = z.object({
  PUBLIC_ORIGIN: z
    .url({ protocol: /^https?$/, abort: true })
    .refine((value) => new URL(value).origin === value, 'must be an origin, without a path'),
  AUTH_PEPPER: secret,
  OPERATOR_TOKEN: secret.optional(),
});

export function loadAppConfig(env: unknown): AppConfig {
  const { PUBLIC_ORIGIN, AUTH_PEPPER, OPERATOR_TOKEN } = environment.parse(env);
  return { publicOrigin: PUBLIC_ORIGIN, authPepper: AUTH_PEPPER, operatorToken: OPERATOR_TOKEN };
}
