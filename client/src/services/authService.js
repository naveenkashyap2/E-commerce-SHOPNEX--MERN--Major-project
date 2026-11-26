import api, { unwrap, toFormData } from './api';

export const authService = {
  register: (values, file) => unwrap(api.post('/auth/register', toFormData(values, { profileImage: file }))),
  login: (values) => unwrap(api.post('/auth/login', values)),
  logout: () => unwrap(api.post('/auth/logout')),
  me: () => unwrap(api.get('/auth/me')),
  changePassword: (values) => unwrap(api.patch('/auth/change-password', values)),
  updateProfile: (values, file) => unwrap(api.patch('/users/me', toFormData(values, { profileImage: file }))),
  listAddresses: () => unwrap(api.get('/users/me/addresses')),
  createAddress: (values) => unwrap(api.post('/users/me/addresses', values)),
  updateAddress: (id, values) => unwrap(api.put(`/users/me/addresses/${id}`, values)),
  deleteAddress: (id) => unwrap(api.delete(`/users/me/addresses/${id}`)),
};
