import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import cartReducer, { persistCart } from '../features/cart/cartSlice';
import settingsReducer from '../features/products/settingsSlice';

export const makeStore = () =>
  configureStore({
    reducer: { auth: authReducer, cart: cartReducer, settings: settingsReducer },
  });

const store = makeStore();

let last = store.getState().cart;
store.subscribe(() => {
  const next = store.getState().cart;
  if (next !== last) {
    last = next;
    persistCart(next);
  }
});

export default store;
