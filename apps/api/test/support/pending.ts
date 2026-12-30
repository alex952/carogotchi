/**
 * The routes of the story that is being built that have no logic yet: they answer `internal`. Whoever
 * gives one its logic takes it out of here, and `unimplemented-routes.test.ts` fails until then. The
 * tests that walk every route leave these out, and take them in by themselves once the list is empty.
 */
export const PENDING: readonly string[] = [
  'POST /api/carogotchis/:id/gift',
  'POST /api/carogotchis/:id/emote',
];

export const isPending = (path: string) => PENDING.includes(`POST ${path}`);
