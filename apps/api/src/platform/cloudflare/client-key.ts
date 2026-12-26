import type { ClientKey } from '../../http/platform-ports';

/**
 * The whole IPv4 address, or the /64 prefix of an IPv6 one: a home or a phone receives at least a
 * whole /64, so with the full address it could be a new client in every request.
 */
export const clientKey: ClientKey = (request) => {
  const address = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!address.includes(':')) return address;
  // An IPv4 address written as IPv6: by its prefix, all of them would be the same client.
  const mapped = /^::ffff:([\d.]+)$/i.exec(address)?.[1];
  if (mapped) return mapped;

  const [head = '', tail] = address.split('::');
  const groups = (part: string) => (part ? part.split(':') : []);
  const before = groups(head);
  const after = groups(tail ?? '');
  const zeros = tail === undefined ? 0 : 8 - before.length - after.length;
  return [...before, ...Array<string>(zeros).fill('0'), ...after]
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(':');
};
