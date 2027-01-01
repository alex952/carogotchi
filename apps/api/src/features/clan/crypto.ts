/** The only place that hashes, compares or draws credentials (AD-27). Hashes are lower-case hex. */
import { isWeakPin } from '@caromagotchi/contracts/pin';

/** Base32 of Crockford: 32 characters, so 5 random bits pick one without bias. */
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 10;

const HMAC = { name: 'HMAC', hash: 'SHA-256' };

export interface PinCredential {
  readonly memberId: string;
  readonly salt: string;
  readonly pin: string;
}

export interface PepperedCrypto {
  /** `code` is already normalised: 10 characters, without the hyphen. */
  hashFamilyCode(code: string): Promise<string>;
  hashPin(credential: PinCredential): Promise<string>;
  /** Compares in constant time. */
  verifyPin(credential: PinCredential, pinHmac: string): Promise<boolean>;
  /** Compares in constant time. */
  isOperatorToken(received: string, expected: string): Promise<boolean>;
  /** The cursor of a page that ends in `id`: it and a signature, which only the server can make. */
  sealCursor(id: string): Promise<string>;
  /** The `id` of a cursor of `sealCursor`; null for anything else. Compares in constant time. */
  openCursor(cursor: string): Promise<string | null>;
}

export function createPepperedCrypto(authPepper: string): PepperedCrypto {
  // The key is kept, not its promise: Workers cannot await a promise that another request made.
  let imported: CryptoKey | undefined;
  const key = async () => {
    imported ??= await crypto.subtle.importKey('raw', fromHex(authPepper), HMAC, false, [
      'sign',
      'verify',
    ]);
    return imported;
  };
  const sign = async (text: string) => crypto.subtle.sign('HMAC', await key(), utf8(text));
  const verify = async (text: string, signature: BufferSource) =>
    crypto.subtle.verify('HMAC', await key(), signature, utf8(text));
  const isSame = async (received: string, expected: string) =>
    verify(received, await sign(expected));
  // 128 bits: with all 256, the longest id would not fit in the 100 characters of a cursor.
  const sealCursor = async (id: string) =>
    `${id}.${toBase64Url(new Uint8Array(await sign(`cursor:v1:${id}`), 0, 16))}`;

  return {
    hashFamilyCode: async (code) => toHex(await sign(`code:v1:${code}`)),
    hashPin: async (credential) => toHex(await sign(pinMessage(credential))),
    verifyPin: (credential, pinHmac) => verify(pinMessage(credential), fromHex(pinHmac)),
    isOperatorToken: isSame,
    sealCursor,
    openCursor: async (cursor) => {
      const id = cursor.slice(0, Math.max(0, cursor.lastIndexOf('.')));
      return (await isSame(cursor, await sealCursor(id))) ? id : null;
    },
  };
}

const pinMessage = ({ memberId, salt, pin }: PinCredential) => `pin:v1:${memberId}${salt}${pin}`;

/** Session and device pass tokens carry 256 random bits, so they need no pepper. */
export async function hashToken(token: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', utf8(token)));
}

export function newToken(): string {
  return toBase64Url(randomBytes(32));
}

/** Without the hyphen. */
export function newFamilyCode(): string {
  return Array.from(randomBytes(CODE_LENGTH), (byte) => CODE_ALPHABET.charAt(byte & 31)).join('');
}

export function newPinSalt(): string {
  return toHex(randomBytes(16));
}

export function newTemporaryPin(): string {
  for (;;) {
    const [value = 0] = crypto.getRandomValues(new Uint16Array(1));
    const pin = String(value % 10_000).padStart(4, '0');
    // Values from 60000 up are drawn again: they would favour the PINs from 0000 to 5535.
    if (value < 60_000 && !isWeakPin(pin)) return pin;
  }
}

/** A temporary PIN for a Member, with what the database keeps of it. */
export async function drawTemporaryPin(peppered: PepperedCrypto, memberId: string) {
  const pin = newTemporaryPin();
  const salt = newPinSalt();
  return { pin, salt, pinHmac: await peppered.hashPin({ memberId, salt, pin }) };
}

const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length));

const utf8 = (text: string) => new TextEncoder().encode(text);

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
