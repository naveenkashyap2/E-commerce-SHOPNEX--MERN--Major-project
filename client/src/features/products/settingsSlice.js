import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { productService } from '../../services/productService';

export const loadPublicSettings = createAsyncThunk('settings/load', async () => (await productService.publicSettings()).settings);

const slice = createSlice({
  name: 'settings',
  initialState: {
    store: { storeName: 'Retail Store', address: '', phone: '', email: '', deliveryCharge: 0, freeDeliveryThreshold: 0, returnPolicy: '', onlinePaymentMethods: ['COD', 'UPI'] },
    loaded: false,
  },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(loadPublicSettings.fulfilled, (s, { payload }) => {
      s.store = { ...s.store, ...payload };
      s.loaded = true;
    });
  },
});

export const selectStore = (s) => s.settings.store;
export default slice.reducer;
