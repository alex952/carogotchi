import { z } from 'zod';

/** A full stat. */
const MOST = 7200;
/** What the action does without an item: no item does less (E04-REQ-58). */
const BASIC = 2880;
const BASIC_ENERGY_COST = 720;

const atLeastBasic = z.int().min(BASIC).max(MOST);

/** Stable for ever: an item is retired with `retired: true`, never removed or reused (AD-10). */
export const itemIdSchema = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);

const common = {
  id: itemIdSchema,
  name: z.string().min(1),
  /** The web takes the definite article from it too. */
  nameWithArticle: z.string().regex(/^una? \S/),
  retired: z.boolean(),
};

/** What an item does comes from its `kind` and its `effect`, never from its id (E04-REQ-04). */
export const itemSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...common,
    kind: z.literal('food'),
    effect: z.strictObject({
      food: atLeastBasic,
      happiness: z.int().min(1).max(MOST).optional(),
    }),
  }),
  z.strictObject({
    ...common,
    kind: z.literal('toy'),
    effect: z.strictObject({
      happiness: atLeastBasic,
      energyCost: z.int().min(0).max(BASIC_ENERGY_COST),
    }),
  }),
  z.strictObject({
    ...common,
    kind: z.literal('medicine'),
    /** Every stat below it goes up to it. */
    effect: z.strictObject({ healFloor: atLeastBasic }),
  }),
]);
export type Item = z.infer<typeof itemSchema>;

/** `items.json`, in the order in which the backpack shows them. */
export const itemsSchema = z
  .array(itemSchema)
  .min(1)
  // What the list of the API reads at most.
  .max(50)
  .refine((items) => new Set(items.map(({ id }) => id)).size === items.length, 'repeated id');

/** `drops.json`: what each occasion can give, with weights. Only items that exist and are in use. */
export function dropsSchemaFor(items: readonly Item[]) {
  const inUse = new Set(items.filter(({ retired }) => !retired).map(({ id }) => id));
  const table = z
    .array(
      z.strictObject({
        itemId: itemIdSchema.refine((id) => inUse.has(id), 'no such item in use'),
        weight: z.int().positive(),
      }),
    )
    .min(1);
  return z.strictObject({ careDay: table, playDay: table, hatch: table, evolve: table });
}
export type Drops = z.infer<ReturnType<typeof dropsSchemaFor>>;
