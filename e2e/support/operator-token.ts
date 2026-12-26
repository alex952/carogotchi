import { readFileSync } from 'node:fs';
import path from 'node:path';

const DEV_VARS = path.resolve(import.meta.dirname, '../../apps/api/.dev.vars');

/** An invented secret of the local Worker. `pnpm dev` and `pnpm preview` create the file. */
export function localSecret(name: 'OPERATOR_TOKEN' | 'AUTH_PEPPER'): string {
  const value = new RegExp(`^${name}=(\\S+)$`, 'm').exec(readFileSync(DEV_VARS, 'utf8'))?.[1];
  if (!value) throw new Error(`No ${name} in ${DEV_VARS}`);
  return value;
}

export const localOperatorToken = () => localSecret('OPERATOR_TOKEN');
