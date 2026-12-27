import { vi } from 'vitest';

const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;

/** Records what reaches the console. The test must call `vi.restoreAllMocks()` afterwards. */
export function captureConsole() {
  const lines: unknown[][] = [];
  for (const method of methods) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      lines.push(args);
    });
  }
  const text = () =>
    lines
      .flat()
      .map((a) =>
        typeof a === 'string' ? a : a instanceof Error ? String(a.stack) : JSON.stringify(a),
      )
      .join('\n');
  return { lines, text };
}
