// Single source of truth for online-order status transitions.
const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
];

// Normal forward flow (admin "update status"). CANCELLED is reached ONLY through
// the cancel endpoint so that stock and payment are always handled.
const FORWARD = {
  PENDING: ['CONFIRMED'],
  CONFIRMED: ['PROCESSING'],
  PROCESSING: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  RETURN_REQUESTED: [],
  CANCELLED: [],
  RETURNED: [],
};

// Statuses from which an order can still be cancelled (never after SHIPPED/DELIVERED).
const CANCELLABLE = ['PENDING', 'CONFIRMED', 'PROCESSING'];
// A customer may only cancel before processing starts.
const CUSTOMER_CANCELLABLE = ['PENDING', 'CONFIRMED'];

const allowedNext = (from) => FORWARD[from] || [];
const canTransition = (from, to) => allowedNext(from).includes(to);
const canCancel = (status, role = 'ADMIN') =>
  (role === 'CUSTOMER' ? CUSTOMER_CANCELLABLE : CANCELLABLE).includes(status);

module.exports = { ORDER_STATUSES, FORWARD, CANCELLABLE, allowedNext, canTransition, canCancel };
