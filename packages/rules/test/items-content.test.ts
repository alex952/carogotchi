/** The nine items and the four tables of story 4.1, and what their schemas refuse. */
import { care, drops, findItem, items } from '@caromagotchi/content/data';
import * as forTheWeb from '@caromagotchi/content/items';
import { dropsSchemaFor, type Item, itemsSchema } from '@caromagotchi/content/items-schema';
import { describe, expect, it } from 'vitest';

/** As E04-REQ-01 writes them, in the order of the backpack. */
const NINE = [
  ['baya', 'Baya', 'una baya', 'food', { food: 4320 }],
  ['galleta', 'Galleta', 'una galleta', 'food', { food: 2880, happiness: 1440 }],
  ['sopa', 'Sopa', 'una sopa', 'food', { food: 7200 }],
  ['pelota', 'Pelota', 'una pelota', 'toy', { happiness: 4320, energyCost: 720 }],
  ['peonza', 'Peonza', 'una peonza', 'toy', { happiness: 2880, energyCost: 0 }],
  ['cometa', 'Cometa', 'una cometa', 'toy', { happiness: 7200, energyCost: 720 }],
  ['tirita', 'Tirita', 'una tirita', 'medicine', { healFloor: 4320 }],
  ['jarabe', 'Jarabe', 'un jarabe', 'medicine', { healFloor: 5760 }],
  ['infusion', 'Infusión', 'una infusión', 'medicine', { healFloor: 7200 }],
] as const;

const FOOD = items.find(({ kind }) => kind === 'food') as Item;
const TOY = items.find(({ kind }) => kind === 'toy') as Item;
const MEDICINE = items.find(({ kind }) => kind === 'medicine') as Item;

describe('items.json', () => {
  it('E04-REQ-01: has the nine items, literally and in order, none retired', () => {
    expect(items).toStrictEqual(
      NINE.map(([id, name, nameWithArticle, kind, effect]) => ({
        id,
        name,
        nameWithArticle,
        kind,
        effect,
        retired: false,
      })),
    );
  });

  it('E04-REQ-01: the module of the web has the same list', () => {
    expect(forTheWeb.items).toEqual(items);
    expect(forTheWeb.findItem('baya')).toEqual(findItem('baya'));
  });

  it('E04-REQ-01: `findItem` gives each one by its id, and nothing for another', () => {
    for (const item of items) expect(findItem(item.id)).toBe(item);
    for (const id of ['nada', '', 'Baya', 'toString']) expect(findItem(id)).toBeUndefined();
  });

  it('E04-REQ-58: no item does less, or costs more, than its action without an item', () => {
    const { feed, play, heal } = care.actions;
    expect([feed.food, play.happiness, play.energyCost, heal.floor]).toEqual([
      2880, 2880, 720, 2880,
    ]);
    for (const { id, kind, effect } of items) {
      if (kind === 'food') expect(effect.food, id).toBeGreaterThanOrEqual(feed.food);
      if (kind === 'toy') {
        expect(effect.happiness, id).toBeGreaterThanOrEqual(play.happiness);
        expect(effect.energyCost, id).toBeLessThanOrEqual(play.energyCost);
      }
      if (kind === 'medicine') expect(effect.healFloor, id).toBeGreaterThanOrEqual(heal.floor);
    }
  });
});

describe('drops.json', () => {
  it('E04-REQ-02: has the four tables, literally', () => {
    const table = (entries: Record<string, number>) =>
      Object.entries(entries).map(([itemId, weight]) => ({ itemId, weight }));

    expect(drops).toStrictEqual({
      careDay: table({ baya: 40, galleta: 25, tirita: 20, peonza: 15 }),
      playDay: table({ pelota: 50, peonza: 30, cometa: 20 }),
      hatch: table({ tirita: 1 }),
      evolve: table({ sopa: 60, jarabe: 25, infusion: 15 }),
    });
  });

  it('E04-REQ-03: gives only items that exist and are not retired', () => {
    for (const { itemId } of Object.values(drops).flat()) {
      expect(findItem(itemId), itemId).toMatchObject({ retired: false });
    }
  });

  it('E04-REQ-02: `playDay` gives only toys, and every item can be won somewhere', () => {
    expect(drops.playDay.map(({ itemId }) => findItem(itemId)?.kind)).toEqual([
      'toy',
      'toy',
      'toy',
    ]);
    const winnable = new Set(
      Object.values(drops)
        .flat()
        .map(({ itemId }) => itemId),
    );
    expect(items.map(({ id }) => id).filter((id) => !winnable.has(id))).toEqual([]);
  });
});

const accepts = (...list: unknown[]) => itemsSchema.safeParse(list).success;

/** The item with those fields changed; one that is `undefined` is taken away. */
function changed(item: Item, fields: Record<string, unknown>): unknown {
  return Object.fromEntries(
    Object.entries({ ...item, ...fields }).filter(([, value]) => value !== undefined),
  );
}

describe('the schema of the items', () => {
  it('E04-REQ-03 (control): accepts one of each kind', () => {
    expect(accepts(FOOD, TOY, MEDICINE)).toBe(true);
  });

  it.each([
    ['an unknown key', { price: 1 }],
    ['an unknown key in the effect', { effect: { food: 2880, hygiene: 1 } }],
    ['an id with a capital', { id: 'Baya' }],
    ['an id with an accent', { id: 'infusión' }],
    ['an id that starts with a digit', { id: '1baya' }],
    ['an empty id', { id: '' }],
    ['an id of 33 characters', { id: 'a'.repeat(33) }],
    ['an unknown kind', { kind: 'hat' }],
    ['no kind', { kind: undefined }],
    ['the effect of a toy', { effect: { happiness: 2880, energyCost: 0 } }],
    ['the effect of a medicine', { effect: { healFloor: 2880 } }],
    ['no effect', { effect: undefined }],
    ['an empty effect', { effect: {} }],
    ['no `retired`', { retired: undefined }],
    ['no name', { name: undefined }],
    ['an empty name', { name: '' }],
    ['no name with its article', { nameWithArticle: undefined }],
    ['a name with a definite article', { nameWithArticle: 'la baya' }],
    ['a name without an article', { nameWithArticle: 'baya' }],
    ['an article without a name', { nameWithArticle: 'una ' }],
  ])('E04-REQ-03: refuses %s', (_, fields) => {
    expect(accepts(changed(FOOD, fields))).toBe(false);
  });

  it('E04-REQ-03: refuses a repeated id, also in a retired one', () => {
    expect(accepts(FOOD, FOOD)).toBe(false);
    expect(accepts(FOOD, { ...TOY, id: FOOD.id, retired: true })).toBe(false);
  });

  it('E04-REQ-03: refuses an empty list and more than 50', () => {
    const many = (length: number) =>
      Array.from({ length }, (_, at) => ({ ...FOOD, id: `invented-${at}` }));

    expect(accepts()).toBe(false);
    expect(accepts(...many(50))).toBe(true);
    expect(accepts(...many(51))).toBe(false);
  });

  it.each([
    ['food', FOOD, { food: 2879 }],
    ['food', FOOD, { food: 7201 }],
    ['food', FOOD, { food: 2880.5 }],
    ['food', FOOD, { food: '2880' }],
    ['food', FOOD, { food: 2880, happiness: 0 }],
    ['food', FOOD, { food: 2880, happiness: 7201 }],
    ['food', FOOD, { food: 2880, happiness: 1.5 }],
    ['toy', TOY, { happiness: 2879, energyCost: 0 }],
    ['toy', TOY, { happiness: 7201, energyCost: 0 }],
    ['toy', TOY, { happiness: 2880, energyCost: -1 }],
    ['toy', TOY, { happiness: 2880, energyCost: 721 }],
    ['toy', TOY, { happiness: 2880, energyCost: 0.5 }],
    ['toy', TOY, { happiness: 2880 }],
    ['medicine', MEDICINE, { healFloor: 2879 }],
    ['medicine', MEDICINE, { healFloor: 7201 }],
    ['medicine', MEDICINE, { healFloor: 2880.5 }],
  ])('E04-REQ-58: refuses a %s with %o', (...[, item, effect]) => {
    expect(accepts({ ...item, effect })).toBe(false);
  });

  it.each([
    ['food', FOOD, { food: 2880 }],
    ['food', FOOD, { food: 7200, happiness: 1 }],
    ['food', FOOD, { food: 7200, happiness: 7200 }],
    ['toy', TOY, { happiness: 2880, energyCost: 0 }],
    ['toy', TOY, { happiness: 7200, energyCost: 720 }],
    ['medicine', MEDICINE, { healFloor: 2880 }],
    ['medicine', MEDICINE, { healFloor: 7200 }],
  ])('E04-REQ-58: accepts the limits, a %s with %o', (...[, item, effect]) => {
    expect(accepts({ ...item, effect })).toBe(true);
  });
});

describe('the schema of the tables', () => {
  const schema = dropsSchemaFor(items);
  const [first] = drops.careDay;
  if (!first) throw new Error('`careDay` is empty');
  const withTable = (careDay: unknown) => schema.safeParse({ ...drops, careDay }).success;

  it('E04-REQ-03 (control): accepts a table of one item with a weight of 1', () => {
    expect(withTable([{ itemId: first.itemId, weight: 1 }])).toBe(true);
  });

  it.each([
    ['a weight of 0', { weight: 0 }],
    ['a weight of -1', { weight: -1 }],
    ['a weight of 1.5', { weight: 1.5 }],
    ['a weight as text', { weight: '1' }],
    ['an item that does not exist', { itemId: 'nada' }],
    ['an unknown key', { price: 1 }],
  ])('E04-REQ-03: refuses %s', (_, fields) => {
    expect(withTable([...drops.careDay.slice(1), { ...first, ...fields }])).toBe(false);
  });

  it('E04-REQ-03: refuses an item that is retired', () => {
    const retired = items.map((item) =>
      item.id === first.itemId ? { ...item, retired: true } : item,
    );

    expect(itemsSchema.safeParse(retired).success, 'control: the list itself is valid').toBe(true);
    expect(dropsSchemaFor(retired).safeParse(drops).success).toBe(false);
  });

  it('E04-REQ-03: refuses an empty, a missing and an unknown table', () => {
    const { hatch: _, ...three } = drops;

    expect(withTable([])).toBe(false);
    expect(schema.safeParse(three).success).toBe(false);
    expect(schema.safeParse({ ...drops, visit: drops.hatch }).success).toBe(false);
  });
});
