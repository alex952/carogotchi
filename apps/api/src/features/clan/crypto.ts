/** The only place that hashes, compares or draws credentials (AD-27). Hashes are lower-case hex. */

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

  return {
    hashFamilyCode: async (code) => toHex(await sign(`code:v1:${code}`)),
    hashPin: async (credential) => toHex(await sign(pinMessage(credential))),
    verifyPin: (credential, pinHmac) => verify(pinMessage(credential), fromHex(pinHmac)),
    isOperatorToken: async (received, expected) => verify(received, await sign(expected)),
  };
}

const pinMessage = ({ memberId, salt, pin }: PinCredential) => `pin:v1:${memberId}${salt}${pin}`;

/** Session and device pass tokens carry 256 random bits, so they need no pepper. */
export async function hashToken(token: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', utf8(token)));
}

export function newToken(): string {
  return btoa(String.fromCharCode(...randomBytes(32)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/** Without the hyphen. */
export function newFamilyCode(): string {
  return Array.from(randomBytes(CODE_LENGTH), (byte) => CODE_ALPHABET.charAt(byte & 31)).join('');
}

export function newPinSalt(): string {
  return toHex(randomBytes(16));
}

const COMMON_PINS = ['1212', '1122', '2580', '0852', '1313', '6969', '1004'];

/**
 * Whether a PIN is too easy to guess (AD-13): one digit four times, a run up or down in which 9 and
 * 0 are neighbours, a year from 1900 to 2099 or a common one. It lives here because the seeding
 * script runs this file in plain Node, which cannot follow an import without its extension.
 */
export function isWeakPin(pin: string): boolean {
  const digits = Array.from(pin, Number);
  const rises = digits.slice(1).map((digit, index) => (digit - (digits[index] ?? 0) + 10) % 10);
  const isRun = [0, 1, 9].some((step) => rises.every((rise) => rise === step));
  return isRun || /^(19|20)/.test(pin) || COMMON_PINS.includes(pin);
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

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
