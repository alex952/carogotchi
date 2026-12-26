import { expect, it } from 'vitest';
import { isWeakPin } from './pin';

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
