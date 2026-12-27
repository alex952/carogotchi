/** Reads the SQL of the migrations. Without imports: the tests of both projects can use it. */

const COMMENT = String.raw`--[^\n]*|/\*[\s\S]*?\*/`;
const QUOTED = `'(?:[^']|'')*'|"(?:[^"]|"")*"`;

/** Matches what is quoted first, so that `--` or `;` inside a text is not taken for SQL. */
const PIECES = new RegExp(`${COMMENT}|${QUOTED}|\\w+|[^\\w]`, 'g');
const IS_COMMENT = new RegExp(`^(?:${COMMENT})$`);
const TRIGGER = /^CREATE\s+(?:TEMP\s+|TEMPORARY\s+)?TRIGGER\b/i;

/**
 * The statements of a file, without comments nor their final `;`. A trigger is one statement: the
 * `;` inside its `BEGIN … END` do not end it, whatever comes before `CREATE`.
 */
export function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let depth = 0;
  const finish = () => {
    if (current.trim()) statements.push(current.trim());
    current = '';
    depth = 0;
  };
  for (const piece of sql.match(PIECES) ?? []) {
    if (piece === ';' && depth === 0) {
      finish();
      continue;
    }
    current += IS_COMMENT.test(piece) ? ' ' : piece;
    if (!TRIGGER.test(current.trimStart())) continue;
    // A `CASE` ends with `END` too.
    if (/^(BEGIN|CASE)$/i.test(piece)) depth += 1;
    if (/^END$/i.test(piece)) depth -= 1;
  }
  finish();
  return statements;
}
