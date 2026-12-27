/** What a command with a `commandId` answered, so that sending it again does nothing twice (AD-41). */
import type { Statement, Store } from './store';

export interface ReceiptKey {
  /** Of the session: nobody can ask for the receipt of another. */
  readonly memberId: string;
  readonly commandId: string;
  readonly requestHash: string;
}

export interface Receipt {
  readonly requestHash: string;
  readonly status: 200 | 201;
  readonly body: object;
}

/** `routeId` is the `{id}` of the path, or empty; `body` is the one already validated. */
export async function hashRequest(action: string, routeId: string, body: unknown): Promise<string> {
  const text = `${action}\n${routeId}\n${JSON.stringify(body, sortedKeys)}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function readReceipt(
  store: Store,
  { memberId, commandId }: ReceiptKey,
): Promise<Receipt | undefined> {
  const [row] = await store.query<{
    request_hash: string;
    status: Receipt['status'];
    response: string;
  }>(
    `SELECT request_hash, status, response FROM command_receipts
     WHERE member_id = ? AND command_id = ?`,
    [memberId, commandId],
  );
  return (
    row && {
      requestHash: row.request_hash,
      status: row.status,
      body: JSON.parse(row.response) as object,
    }
  );
}

/** Every command of an `idempotent` route puts it in its batch, with exactly what it answers. */
export function receiptStatement(
  { receipt, now }: { readonly receipt?: ReceiptKey; readonly now: number },
  status: Receipt['status'],
  body: object,
): Statement {
  if (!receipt) throw new Error('A receipt needs a route declared as idempotent');
  return {
    sql: `INSERT INTO command_receipts
            (member_id, command_id, request_hash, status, response, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    params: [
      receipt.memberId,
      receipt.commandId,
      receipt.requestHash,
      status,
      JSON.stringify(body),
      now,
    ],
  };
}

function sortedKeys(_key: string, value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).sort(([one], [other]) => (one < other ? -1 : 1)));
}
