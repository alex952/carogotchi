/** The statement that deletes old visits is written down (E06-REQ-90). It runs in `social/schema.test.ts`. */
import { describe, expect, it } from 'vitest';
import { read, walk } from '../support/repo';
import { VISIT_CLEAN_UP } from '../support/visit-clean-up';

const DESIGN =
  '_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/' +
  'arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md';

const oneSpace = (text: string) => text.replace(/\s+/g, ' ');

describe('the clean-up of visits', () => {
  it('E06-REQ-90: is declared in the weekly clean-up file or, until it exists, in the design', () => {
    const cleanUp = walk('apps/api').filter((file) => /clean-?up[^/]*\.sql$/i.test(file));

    for (const file of cleanUp) expect(oneSpace(read(file)), file).toContain(VISIT_CLEAN_UP);
    if (cleanUp.length === 0) expect(oneSpace(read(DESIGN))).toContain(VISIT_CLEAN_UP);
  });
});
