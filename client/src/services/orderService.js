import api, { unwrap } from './api';

export const orderService = {
  quote: (payload) => unwrap(api.post('/orders/quote', payload)),
  place: (payload, idempotencyKey) => unwrap(api.post('/orders', payload, { headers: { 'Idempotency-Key': idempotencyKey } })),
  mine: (params) => unwrap(api.get('/orders/my', { params })),
  list: (params) => unwrap(api.get('/orders', { params })),
  get: (id) => unwrap(api.get(`/orders/${id}`)),
  updateStatus: (id, status, note) => unwrap(api.patch(`/orders/${id}/status`, { status, note })),
  cancel: (id, reason) => unwrap(api.patch(`/orders/${id}/cancel`, { reason })),
  invoice: (id) => unwrap(api.get(`/orders/${id}/invoice`)),

  getCart: () => unwrap(api.get('/cart')),
  saveCart: (items) => unwrap(api.put('/cart', { items })),
  validateCoupon: (payload) => unwrap(api.post('/offers/validate', payload)),

  verifyPayment: (payload) => unwrap(api.post('/payments/verify', payload)),
  payments: (params) => unwrap(api.get('/payments', { params })),
  collectPayment: (id, transactionId) => unwrap(api.post(`/payments/${id}/collect`, { transactionId })),
  confirmRefund: (id, transactionId) => unwrap(api.post(`/payments/${id}/confirm-refund`, { transactionId })),

  returns: (params) => unwrap(api.get('/returns', { params })),
  lookupReturnSale: (invoice) => unwrap(api.get('/returns/lookup', { params: { invoice } })),
  createReturn: (payload, idempotencyKey) => unwrap(api.post('/returns', payload, { headers: { 'Idempotency-Key': idempotencyKey } })),
  updateReturnStatus: (id, status, restock) => unwrap(api.patch(`/returns/${id}/status`, { status, restock })),
};
