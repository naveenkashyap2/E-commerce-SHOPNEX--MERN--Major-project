import api, { unwrap, downloadFile } from './api';

export const salesService = {
  list: (params) => unwrap(api.get('/sales', { params })),
  get: (id) => unwrap(api.get(`/sales/${id}`)),
  invoice: (saleId) => unwrap(api.get(`/sales/${saleId}/invoice`)),
  previewPos: (payload) => unwrap(api.post('/sales/pos/preview', payload)),
  createPos: (payload, idempotencyKey) => unwrap(api.post('/sales/pos', payload, { headers: { 'Idempotency-Key': idempotencyKey } })),
  counters: () => unwrap(api.get('/sales/counters')),
  exportCsv: (params) => downloadFile('/sales/export', params, 'sales.csv'),
  invoicePdf: (saleId, filename) => downloadFile(`/sales/${saleId}/invoice`, { format: 'pdf', download: '1' }, `${filename || 'invoice'}.pdf`),
  orderInvoicePdf: (orderId, filename) => downloadFile(`/orders/${orderId}/invoice`, { format: 'pdf', download: '1' }, `${filename || 'invoice'}.pdf`),
  posSettings: () => unwrap(api.get('/settings/pos')),
  myCounter: () => unwrap(api.get('/counters/my')),
};
