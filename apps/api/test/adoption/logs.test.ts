/** What a request of the game leaves in the log (AD-48). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adopted, kidAtHome, success } from '../support/adoption';
import {
  adopt,
  hatch,
  listMine,
  newCommandId,
  seedCarogotchi,
  takeCare,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { rows, update } from '../support/inspect';
import { LOG_KEYS } from '../support/seams';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

describe('the log of a request about a Carogotchi', () => {
  it('E02-REQ-50: holds the five fields and no name, body, commandId nor id', async () => {
    const { phone, kid } = await kidAtHome();
    const other = await seedCarogotchi((await kidOfAnotherFamily()).id);
    const logs = captureConsole();
    const commands = [newCommandId(), newCommandId(), newCommandId(), newCommandId()] as const;
    const name = 'Zarzamora';

    const { carogotchi } = await adopted(await adopt(phone, commands[0]));
    await success(await takeCare(phone, carogotchi.id, 'warm', commands[1]));
    await update('carogotchis', carogotchi.id, { warmth: 5 });
    await success(await hatch(phone, carogotchi.id, name, commands[2]));
    await success(await hatch(phone, carogotchi.id, name, commands[2]));
    await success(await listMine(phone));
    await takeCare(phone, other.id, 'warm', commands[3]);
    await hatch(phone, carogotchi.id, `${name}!!`);

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records.length).toBeGreaterThanOrEqual(7);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    const text = logs.text();
    for (const secret of [...commands, name, carogotchi.id, other.id, kid.display_name]) {
      expect(text).not.toContain(secret);
    }
  });

  it('E02-REQ-50: a failure inside a command logs no name either', async () => {
    const { phone } = await kidAtHome();
    const { carogotchi } = await adopted(await adopt(phone));
    // A row that no route can leave: the Species is not in the content.
    await update('carogotchis', carogotchi.id, { species_id: 'unknown', warmth: 5 });
    const logs = captureConsole();

    await hatch(phone, carogotchi.id, 'Zarzamora');

    expect(logs.text()).not.toContain('Zarzamora');
    expect(logs.text()).not.toContain(carogotchi.id);
    expect((await rows('carogotchis'))[0]?.stage).toBe('egg');
  });
});

/** A Member who is not the one signed in. */
async function kidOfAnotherFamily() {
  const found = (await rows('members')).find((row) => row.display_name === 'Clara');
  return { id: String(found?.id) };
}
