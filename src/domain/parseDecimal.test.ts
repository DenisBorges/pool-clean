import { describe, expect, it } from 'vitest';
import { parseDecimal } from './parseDecimal';

describe('parseDecimal (seção 16.1)', () => {
  it.each([
    ['', null],
    ['  ', null],
    ['1,5', 1.5],
    ['1.5', 1.5],
    ['0.2', 0.2],
    [',5', 0.5],
    ['.5', 0.5],
    ['5.', 5],
    ['5,', 5],
    ['R$ 40,00', 40],
    ['1.234', 1234],
    ['1.234,50', 1234.5],
    ['1.234.567', 1234567],
    ['0.500', 0.5],
    ['12.34', 12.34],
    ['0', 0],
    ['-1', NaN],
    ['abc', NaN],
    ['1e3', NaN],
    ['1,2,3', NaN],
    ['1.23.456', NaN],
  ])('%j -> %s', (input, expected) => {
    expect(parseDecimal(input)).toBe(expected);
  });

  it('aceita ausência de valor', () => {
    expect(parseDecimal(null)).toBeNull();
    expect(parseDecimal(undefined)).toBeNull();
  });
});
