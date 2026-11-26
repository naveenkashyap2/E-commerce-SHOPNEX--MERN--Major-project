import { describe, expect, it } from 'vitest';
import reducer, { addItem, clearCart, lineKey, removeItem, setQuantity, toQuoteItems } from '../features/cart/cartSlice';

const product = { productName: 'Tee', itemCode: 'D01', sku: 'SKU1', sellingPrice: 49900, discount: 0, stock: 5 };
const base = { items: [], couponCode: '' };

describe('cart slice', () => {
  it('adds a line and merges identical variants', () => {
    let s = reducer(base, addItem({ itemId: 'a', quantity: 2, size: 'M', product }));
    s = reducer(s, addItem({ itemId: 'a', quantity: 1, size: 'M', product }));
    expect(s.items).toHaveLength(1);
    expect(s.items[0].quantity).toBe(3);
  });

  it('keeps different sizes as separate lines', () => {
    let s = reducer(base, addItem({ itemId: 'a', quantity: 1, size: 'M', product }));
    s = reducer(s, addItem({ itemId: 'a', quantity: 1, size: 'L', product }));
    expect(s.items).toHaveLength(2);
  });

  it('never exceeds the known stock', () => {
    let s = reducer(base, addItem({ itemId: 'a', quantity: 99, product }));
    expect(s.items[0].quantity).toBe(5);
    s = reducer(s, setQuantity({ key: lineKey(s.items[0]), quantity: 50 }));
    expect(s.items[0].quantity).toBe(5);
    s = reducer(s, setQuantity({ key: lineKey(s.items[0]), quantity: 0 }));
    expect(s.items[0].quantity).toBe(1);
  });

  it('removes lines and clears the cart', () => {
    let s = reducer(base, addItem({ itemId: 'a', quantity: 1, product }));
    s = reducer(s, removeItem(lineKey(s.items[0])));
    expect(s.items).toHaveLength(0);
    s = reducer({ items: [{ itemId: 'a', quantity: 1, product }], couponCode: 'X' }, clearCart());
    expect(s).toEqual({ items: [], couponCode: '' });
  });

  it('sends only ids and quantities to the server quote (never prices)', () => {
    const q = toQuoteItems([{ itemId: 'a', quantity: 2, size: 'M', product }]);
    expect(q).toEqual([{ itemId: 'a', quantity: 2, size: 'M', color: undefined }]);
    expect(JSON.stringify(q)).not.toContain('sellingPrice');
  });
});
