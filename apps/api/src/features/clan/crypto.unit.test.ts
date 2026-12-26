import { describe, expect, it, vi } from 'vitest';
import {
  createPepperedCrypto,
  hashToken,
  isWeakPin,
  newFamilyCode,
  newPinSalt,
  newTemporaryPin,
  newToken,
} from './crypto';

// Test vectors published in AD-27.
const peppered = createPepperedCrypto(
  '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
);
const credential = {
  memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
  salt: '00112233445566778899aabbccddeeff',
  pin: '4071',
};
const PIN_HMAC = '4e880131386752216b671247d08078897c7530156c250510792ff1841a88358d';

describe('AD-27 vectors', () => {
  it('hashes a family code', async () => {
    expect(await peppered.hashFamilyCode('7K3MQ9XW2T')).toBe(
      'd20edd225dc3f98b9cb7583c2f36a997378be25d0c8d1dc8d4c15819b8df0bd1',
    );
  });

  it('hashes a PIN', async () => {
    expect(await peppered.hashPin(credential)).toBe(PIN_HMAC);
  });
});

it('verifies a PIN only for its member and salt', async () => {
  expect(await peppered.verifyPin(credential, PIN_HMAC)).toBe(true);
  expect(await peppered.verifyPin({ ...credential, pin: '4072' }, PIN_HMAC)).toBe(false);
  expect(await peppered.verifyPin({ ...credential, salt: newPinSalt() }, PIN_HMAC)).toBe(false);
  expect(await peppered.verifyPin({ ...credential, memberId: crypto.randomUUID() }, PIN_HMAC)).toBe(
    false,
  );
});

it('tells the operator token from any other text', async () => {
  const token = 'ab'.repeat(32);
  expect(await peppered.isOperatorToken(token, token)).toBe(true);
  expect(await peppered.isOperatorToken(`${token}0`, token)).toBe(false);
  expect(await peppered.isOperatorToken('', token)).toBe(false);
});

it('hashes the text of a token with SHA-256', async () => {
  expect(await hashToken('abc')).toBe(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
});

it('draws credentials in the formats of AD-27', () => {
  expect(newToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(newPinSalt()).toMatch(/^[0-9a-f]{32}$/);
  expect(newFamilyCode()).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
  expect(newTemporaryPin()).toMatch(/^[0-9]{4}$/);
});

it('draws the characters of a code from the whole alphabet', () => {
  // 5000 characters: that one of the 32 is missing by chance is unthinkable.
  const drawn = new Set(Array.from({ length: 500 }, newFamilyCode).join(''));

  expect([...drawn].sort().join('')).toBe('0123456789ABCDEFGHJKMNPQRSTVWXYZ');
});

it('draws a temporary PIN again when the value would favour low numbers or is weak', () => {
  const draws = [65_535, 60_000, 59_999, 51_234, 54_071];
  const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    (array as Uint16Array)[0] = draws.shift() ?? 0;
    return array;
  });

  expect(newTemporaryPin()).toBe('4071');

  expect(random).toHaveBeenCalledTimes(5);
  random.mockRestore();
});

it('rejects exactly the PINs that the product owner listed', () => {
  const listed = [
    ...['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999'],
    ...['0123', '1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901', '9012'],
    ...['3210', '4321', '5432', '6543', '7654', '8765', '9876', '0987', '1098', '2109'],
    ...['1212', '1122', '2580', '0852', '1313', '6969', '1004'],
    ...Array.from({ length: 200 }, (_, index) => String(1900 + index)),
  ];
  const all = Array.from({ length: 10_000 }, (_, value) => String(value).padStart(4, '0'));

  expect(all.filter(isWeakPin)).toEqual([...new Set(listed)].sort());
});
