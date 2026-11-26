import api, { unwrap, toFormData } from './api';

const itemFormData = (values, files, existingImages) => {
  const fd = toFormData(values, { images: files });
  if (existingImages) existingImages.forEach((u) => fd.append('existingImages', u));
  if (existingImages && existingImages.length === 0) fd.append('existingImages', '[]');
  return fd;
};

export const productService = {
  list: (params) => unwrap(api.get('/items', { params })),
  get: (id) => unwrap(api.get(`/items/${id}`)),
  facets: () => unwrap(api.get('/items/facets')),
  trending: (limit = 8) => unwrap(api.get('/items/trending', { params: { limit } })),
  create: (values, files) => unwrap(api.post('/items', itemFormData(values, files))),
  update: (id, values, files, existingImages) => unwrap(api.put(`/items/${id}`, itemFormData(values, files, existingImages))),
  setStatus: (id, status) => unwrap(api.patch(`/items/${id}/status`, { status })),
  remove: (id) => unwrap(api.delete(`/items/${id}`)),

  categories: (params) => unwrap(api.get('/categories', { params })),
  createCategory: (values, file) => unwrap(api.post('/categories', toFormData(values, { image: file }))),
  updateCategory: (id, values, file) => unwrap(api.put(`/categories/${id}`, toFormData(values, { image: file }))),
  setCategoryStatus: (id, status) => unwrap(api.patch(`/categories/${id}/status`, { status })),
  removeCategory: (id) => unwrap(api.delete(`/categories/${id}`)),

  publicOffers: () => unwrap(api.get('/offers/public')),
  publicSettings: () => unwrap(api.get('/settings/public')),
};
