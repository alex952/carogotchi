const COMMON_PINS = ['1212', '1122', '2580', '0852', '1313', '6969', '1004'];

/**
 * Whether a PIN of four digits is too easy to guess (AD-13): one digit four times, a run up or down
 * in which 9 and 0 are neighbours, a year from 1900 to 2099 or a common one. The web asks it before
 * it sends a PIN; the server asks it again and decides.
 *
 * This file imports nothing: the seeding script loads it in plain Node, which cannot follow a
 * relative import without its extension.
 */
export function isWeakPin(pin: string): boolean {
  const digits = Array.from(pin, Number);
  const rises = digits.slice(1).map((digit, index) => (digit - (digits[index] ?? 0) + 10) % 10);
  const isRun = [0, 1, 9].some((step) => rises.every((rise) => rise === step));
  return isRun || /^(19|20)/.test(pin) || COMMON_PINS.includes(pin);
}
