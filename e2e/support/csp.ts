/** Parses a Content-Security-Policy header into directive -> sources. */
export function parseCsp(header: string): Map<string, string[]> {
  return new Map(
    header
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [(name as string).toLowerCase(), sources]),
  );
}
