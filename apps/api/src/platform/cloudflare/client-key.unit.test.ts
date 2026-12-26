import { expect, it } from 'vitest';
import { clientKey } from './client-key';

const keyOf = (address: string) =>
  clientKey(new Request('http://localhost', { headers: { 'CF-Connecting-IP': address } }));

it.each([
  ['203.0.113.7', '203.0.113.7'],
  ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ['2001:db8:1:2:ffff::1', '2001:db8:1:2'],
  ['2001:0DB8:0001:0002::', '2001:db8:1:2'],
  ['2001:db8::1', '2001:db8:0:0'],
  ['2001:db8::1:2:3:4:5', '2001:db8:0:1'],
  ['::1', '0:0:0:0'],
  ['::ffff:203.0.113.7', '203.0.113.7'],
])('counts %s as %s', (address, key) => {
  expect(keyOf(address)).toBe(key);
});

it('counts together the requests without an address', () => {
  expect(clientKey(new Request('http://localhost'))).toBe('unknown');
});
