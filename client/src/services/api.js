import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  withCredentials: true,
  timeout: 30000,
});

// Session expired / logged out elsewhere: let the app clear its state (not for the login/me probes)
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !/\/auth\/(login|me|register)/.test(url)) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

/** Friendly message for any failed request. */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (error.message === 'Network Error') return 'Cannot reach the server. Check your connection.';
  return fallback;
};

/** Field errors from the API as { field: message } (for form.setError). */
export const getFieldErrors = (error) => {
  const out = {};
  (error?.response?.data?.errors || []).forEach((e) => {
    if (e && e.field && e.message) out[e.field] = e.message;
  });
  return out;
};

export const unwrap = (promise) => promise.then((res) => res.data.data);

export const toFormData = (values, fileFields = {}) => {
  const fd = new FormData();
  Object.entries(values).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, x));
    else fd.append(k, v);
  });
  Object.entries(fileFields).forEach(([k, files]) => {
    (Array.isArray(files) ? files : [files]).filter(Boolean).forEach((f) => fd.append(k, f));
  });
  return fd;
};

/** Download a file from an authenticated endpoint (CSV / PDF). */
export async function downloadFile(url, params, filename) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const blob = new Blob([res.data], { type: res.headers['content-type'] });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}

export default api;
