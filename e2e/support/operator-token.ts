import { readFileSync } from 'node:fs';
import path from 'node:path';

const DEV_VARS = path.resolve(import.meta.dirname, '../../apps/api/.dev.vars');

/** The operator secret of the local Worker. `pnpm dev` and `pnpm preview` create the file. */
export function localOperatorToken(): string {
  const token = /^OPERATOR_TOKEN=(\S+)$/m.exec(readFileSync(DEV_VARS, 'utf8'))?.[1];
  if (!token) throw new Error(`No OPERATOR_TOKEN in ${DEV_VARS}`);
  return token;
}
