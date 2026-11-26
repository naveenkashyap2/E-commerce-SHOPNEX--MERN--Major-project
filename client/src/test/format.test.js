import { describe, expect, it } from 'vitest';
import { discountedPrice, formatMoney, fromPaise, initials, toPaise } from '../utils/format';

describe('money helpers (display/input only - the server does all calculation)', () => {
  it('converts rupees to integer paise without float drift', () => {
    expect(toPaise('19.99')).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
    expect(toPaise('1.005')).toBe(101);
  });

  it('converts paise back to rupees', () => {
    expect(fromPaise(1999)).toBe(19.99);
    expect(fromPaise(undefined)).toBe(0);
  });

  it('formats paise as Indian rupees', () => {
    expect(formatMoney(123456)).toContain('1,234.56');
    expect(formatMoney(0)).toContain('0.00');
  });

  it('prefers the server price and falls back to a display estimate', () => {
    expect(discountedPrice({ sellingPrice: 10000, discount: 10, discountedPrice: 9000 })).toBe(9000);
    expect(discountedPrice({ sellingPrice: 10000, discount: 10 })).toBe(9000);
    expect(discountedPrice(null)).toBe(0);
  });

  it('builds initials', () => {
    expect(initials('Asha Rao Kumar')).toBe('AR');
  });
});
