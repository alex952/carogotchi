/** The statement that deletes old receipts is written down (E02-REQ-35). */
import { describe, expect, it } from 'vitest';
import { read, walk } from '../support/repo';

const DESIGN =
  '_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/' +
  'arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md';
const STATEMENT =
  /DELETE\s+FROM\s+command_receipts\s+WHERE\s+created_at\s*<=\s*:now\s*-\s*604800000/i;

describe('the clean-up of receipts', () => {
  it('E02-REQ-35: is declared in the weekly clean-up file or, until it exists, in the design', () => {
    const cleanUp = walk('apps/api').filter((file) => /clean-?up[^/]*\.sql$/i.test(file));

    for (const file of cleanUp) expect(read(file), file).toMatch(STATEMENT);
    if (cleanUp.length === 0) expect(read(DESIGN)).toMatch(STATEMENT);
  });
});
