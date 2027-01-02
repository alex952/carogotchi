import { z } from 'zod';

/**
 * How the web reads an answer whose schema is strict, as those of E01: with the same rules, but leaving out
 * each key that it does not know, however deep. An open page outlives a deploy that adds one (AD-44). The
 * strict schema is still what the API is held to. Never for a request.
 */
export const tolerant = <Schema extends z.ZodType>(schema: Schema): Schema =>
  withoutRefusing(schema) as Schema;

function withoutRefusing(schema: z.ZodType): z.ZodType {
  if (schema instanceof z.ZodObject) {
    const shape = Object.entries<z.ZodType>(schema.shape);
    return z.object(Object.fromEntries(shape.map(([key, value]) => [key, withoutRefusing(value)])));
  }
  if (schema instanceof z.ZodArray) return z.array(withoutRefusing(schema.element as z.ZodType));
  if (schema instanceof z.ZodDiscriminatedUnion) {
    const options = schema.options.map((option) => withoutRefusing(option as z.ZodType));
    return z.union(options);
  }
  return schema;
}
