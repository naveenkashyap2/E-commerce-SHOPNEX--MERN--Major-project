import api, { unwrap, downloadFile } from './api';

export const adminService = {
  // staff
  users: (params) => unwrap(api.get('/users', { params })),
  createUser: (values) => unwrap(api.post('/users', values)),
  updateUser: (id, values) => unwrap(api.put(`/users/${id}`, values)),
  setUserStatus: (id, status) => unwrap(api.patch(`/users/${id}/status`, { status })),

  // counters
  counters: (params) => unwrap(api.get('/counters', { params })),
  createCounter: (values) => unwrap(api.post('/counters', values)),
  updateCounter: (id, values) => unwrap(api.put(`/counters/${id}`, values)),
  setCounterStatus: (id, status) => unwrap(api.patch(`/counters/${id}/status`, { status })),

  // customers
  customers: (params) => unwrap(api.get('/customers', { params })),
  createCustomer: (values) => api.post('/customers', values).then((r) => r.data.data),
  updateCustomer: (id, values) => unwrap(api.put(`/customers/${id}`, values)),
  setCustomerStatus: (id, status) => unwrap(api.patch(`/customers/${id}/status`, { status })),
  customerHistory: (id, params) => unwrap(api.get(`/customers/${id}/history`, { params })),

  // offers
  offers: (params) => unwrap(api.get('/offers', { params })),
  createOffer: (values) => unwrap(api.post('/offers', values)),
  updateOffer: (id, values) => unwrap(api.put(`/offers/${id}`, values)),
  setOfferStatus: (id, status) => unwrap(api.patch(`/offers/${id}/status`, { status })),

  // inventory
  inventory: (params) => unwrap(api.get('/inventory', { params })),
  stockHistory: (params) => unwrap(api.get('/inventory/history', { params })),
  lowStock: (params) => unwrap(api.get('/inventory/low-stock', { params })),
  stockIn: (values) => unwrap(api.post('/inventory/stock-in', values)),
  adjustStock: (values) => unwrap(api.post('/inventory/adjustment', values)),
  exportInventory: () => downloadFile('/inventory/export', undefined, 'inventory.csv'),

  // reports
  report: (name, params) => unwrap(api.get(`/reports/${name}`, { params })),
  reportCsv: (name, params) => downloadFile(`/reports/${name}`, { ...params, format: 'csv' }, `${name}-report.csv`),

  // settings & notifications
  settings: () => unwrap(api.get('/settings')),
  saveSettings: (formData) => unwrap(api.put('/settings', formData)),
  notifications: (params) => unwrap(api.get('/notifications', { params })),
  markNotificationsRead: () => unwrap(api.patch('/notifications/read-all')),

  invoices: (params) => unwrap(api.get('/invoices', { params })),
};
