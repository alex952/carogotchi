import path from 'node:path';

interface LocalPorts {
  /** Of `pnpm dev`. */
  readonly dev: number;
  /** Of `pnpm preview`, which serves the built output. */
  readonly preview: number;
}

/** Two worktrees can serve at the same time only on ports of their own. */
export function localPorts(env: Readonly<Record<string, string | undefined>>): LocalPorts {
  const port = (name: string, usual: number): number => {
    const value = env[name];
    if (!value) return usual;
    const chosen = Number(value);
    if (Number.isInteger(chosen) && chosen >= 1024 && chosen <= 65_535) return chosen;
    throw new Error(`${name} must be a port from 1024 to 65535, not «${value}»`);
  };
  const ports = { dev: port('CARO_DEV_PORT', 5173), preview: port('CARO_PREVIEW_PORT', 4173) };
  if (ports.dev === ports.preview) {
    throw new Error('CARO_DEV_PORT and CARO_PREVIEW_PORT must be different');
  }
  return ports;
}

/** Those of this worktree. What is exported in the shell wins over `.env.local` of the root. */
export function readLocalPorts(): LocalPorts {
  try {
    process.loadEnvFile(path.resolve(import.meta.dirname, '../../.env.local'));
  } catch (error) {
    // Most worktrees have no such file.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return localPorts(process.env);
}
