import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';

export const loadMe = createAsyncThunk('auth/loadMe', async (_, { rejectWithValue }) => {
  try {
    return await authService.me();
  } catch (err) {
    // 401 simply means "not logged in" - not an error to show
    return rejectWithValue(err.response?.status === 401 ? null : getErrorMessage(err));
  }
});

export const login = createAsyncThunk('auth/login', async (values, { rejectWithValue }) => {
  try {
    return await authService.login(values);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, 'Login failed'));
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await authService.logout();
  } catch (err) {
    /* the cookie is cleared locally on next 401 anyway */
  }
});

const slice = createSlice({
  name: 'auth',
  initialState: { user: null, customer: null, status: 'loading', error: null },
  reducers: {
    setSession(state, { payload }) {
      state.user = payload.user;
      state.customer = payload.customer || null;
      state.status = 'ready';
    },
    clearSession(state) {
      state.user = null;
      state.customer = null;
      state.status = 'ready';
    },
    updateUser(state, { payload }) {
      state.user = { ...state.user, ...payload };
    },
  },
  extraReducers: (b) => {
    b.addCase(loadMe.fulfilled, (s, { payload }) => {
      s.user = payload.user;
      s.customer = payload.customer || null;
      s.status = 'ready';
    });
    b.addCase(loadMe.rejected, (s) => {
      s.user = null;
      s.customer = null;
      s.status = 'ready';
    });
    b.addCase(login.pending, (s) => {
      s.error = null;
    });
    b.addCase(login.fulfilled, (s, { payload }) => {
      s.user = payload.user;
      s.customer = payload.customer || null;
      s.status = 'ready';
    });
    b.addCase(login.rejected, (s, { payload }) => {
      s.error = payload;
    });
    b.addCase(logout.fulfilled, (s) => {
      s.user = null;
      s.customer = null;
    });
  },
});

export const { setSession, clearSession, updateUser } = slice.actions;
export const selectUser = (s) => s.auth.user;
export const selectAuthReady = (s) => s.auth.status === 'ready';
export default slice.reducer;
