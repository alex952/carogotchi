/** There is one list of weak PINs, in `packages/contracts`, and both sides use it (E01-REQ-158). */
import { describe, expect, it } from 'vitest';
import { read, sources, stripComments } from '../support/repo';

const RULE = 'packages/contracts/src/pin.ts';
const code = (file: string) => stripComments(read(file));

describe('the weak PIN rule', () => {
  it('E01-REQ-158: no other production source holds a list of common PINs', () => {
    const lists = sources().filter((file) => {
      const text = code(file);
      return ['2580', '6969', '1004'].filter((pin) => text.includes(`'${pin}'`)).length >= 2;
    });

    expect(lists).toEqual([RULE]);
  });

  it.each(['apps/api/src/', 'apps/web/src/'])(
    'E01-REQ-158: %s takes the rule from the contracts',
    (root) => {
      const users = sources().filter(
        (file) => file.startsWith(root) && code(file).includes('@caromagotchi/contracts/pin'),
      );

      expect(users, `files of ${root} that import the rule`).not.toEqual([]);
    },
  );
});
