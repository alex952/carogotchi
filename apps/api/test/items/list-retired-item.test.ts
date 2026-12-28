/**
 * An item that the content has retired: whoever has it keeps it, and the backpack does not show it.
 * The content is replaced for the whole file, because none of the nine is retired yet.
 */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  const items = content.items.map((item) =>
    item.id === 'galleta' ? { ...item, retired: true } : item,
  );
  return { ...content, items, findItem: (id: string) => items.find((item) => item.id === id) };
});

// The Worker entry point has already loaded the content.
vi.resetModules();
const { kidAtHome, success } = await import('../support/adoption');
const { resetDatabase } = await import('../support/database');
const { listItems, seedStack, stacksOf } = await import('../support/items');

it('E04-REQ-18: a retired item is not listed, and its stack stays', async () => {
  await resetDatabase();
  const { phone, kid } = await kidAtHome();
  for (const itemId of ['sopa', 'galleta', 'baya']) await seedStack(kid.id, itemId, 2);

  const { body } = await success(await listItems(phone));

  expect(body.items).toStrictEqual([
    { itemId: 'baya', quantity: 2 },
    { itemId: 'sopa', quantity: 2 },
  ]);
  expect(await stacksOf(kid.id)).toHaveLength(3);
});
