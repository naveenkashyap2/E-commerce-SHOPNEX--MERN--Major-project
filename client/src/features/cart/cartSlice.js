import { createSlice } from '@reduxjs/toolkit';

const KEY = 'retail-erp-cart';

const load = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return raw && Array.isArray(raw.items) ? raw : null;
  } catch (e) {
    return null;
  }
};

export const persistCart = (state) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ items: state.items, couponCode: state.couponCode }));
  } catch (e) {
    /* storage unavailable - the cart still works in memory */
  }
};

export const toQuoteItems = (items) => items.map((l) => ({ itemId: l.itemId, quantity: l.quantity, size: l.size || undefined, color: l.color || undefined }));

export const lineKey = (l) => `${l.itemId}|${l.size || ''}|${l.color || ''}`;

const initial = load() || { items: [], couponCode: '' };

// items: [{ itemId, quantity, size, color, product: { productName, itemCode, sku, sellingPrice, discount, stock, image } }]
const slice = createSlice({
  name: 'cart',
  initialState: { items: initial.items, couponCode: initial.couponCode || '' },
  reducers: {
    addItem(state, { payload }) {
      const max = payload.product?.stock ?? 999;
      const found = state.items.find((l) => lineKey(l) === lineKey(payload));
      if (found) found.quantity = Math.min(max, found.quantity + (payload.quantity || 1));
      else state.items.push({ ...payload, quantity: Math.min(max, payload.quantity || 1) });
    },
    setQuantity(state, { payload }) {
      const line = state.items.find((l) => lineKey(l) === payload.key);
      if (!line) return;
      const max = line.product?.stock ?? 999;
      line.quantity = Math.max(1, Math.min(max, Number(payload.quantity) || 1));
    },
    removeItem(state, { payload }) {
      state.items = state.items.filter((l) => lineKey(l) !== payload);
    },
    setCoupon(state, { payload }) {
      state.couponCode = payload || '';
    },
    replaceItems(state, { payload }) {
      state.items = payload;
    },
    clearCart(state) {
      state.items = [];
      state.couponCode = '';
    },
  },
});

export const { addItem, setQuantity, removeItem, setCoupon, replaceItems, clearCart } = slice.actions;
export const selectCartItems = (s) => s.cart.items;
export const selectCartCount = (s) => s.cart.items.reduce((a, l) => a + l.quantity, 0);
export default slice.reducer;
