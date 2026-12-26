import { expect, it } from 'vitest';
import { formatFamilyCode, normaliseFamilyCode } from './family-code';

it.each([
  ['7K3MQ-9XW2T', '7K3MQ9XW2T'],
  [' 7k3mq 9xw2t ', '7K3MQ9XW2T'],
  ['oOiIl-LAAAA', '001111AAAA'],
  ['7K3MQ-9XW2', null],
  ['7K3MQ-9XW2TT', null],
  ['7K3MQ-9XW2U', null],
  ['7K3MQ_9XW2T', null],
  ['', null],
])('normalises %j to %j', (typed, code) => {
  expect(normaliseFamilyCode(typed)).toBe(code);
});

it('shows a code in two groups of five', () => {
  expect(formatFamilyCode('7K3MQ9XW2T')).toBe('7K3MQ-9XW2T');
});
