const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination } = require('../utils/helpers');
const { parseRange } = require('../utils/date');
const { ORDER_STATUSES, allowedNext, canCancel } = require('../utils/orderStatus');
const orderService = require('../services/orderService');
const paymentService = require('../services/paymentService');

const withMeta = (order, role) => {
  const o = order.toObject ? order.toObject() : order;
  return { ...o, nextStatuses: allowedNext(o.orderStatus), canCancel: canCancel(o.orderStatus, role) };
};

async function myCustomer(user) {
  const c = await Customer.findOne({ user: user._id });
  if (!c) throw new ApiError(404, 'Customer profile not found');
  return c;
}

// POST /api/orders/quote  (cart totals, works for guests too)
exports.quote = asyncHandler(async (req, res) => ok(res, await orderService.quote(req.user, req.body)));

// POST /api/orders  (customer checkout)
exports.placeOrder = asyncHandler(async (req, res) => {
  const { order, duplicate } = await orderService.placeOrder(req.user, req.body, req.get('Idempotency-Key'));
  let gateway;
  if (order.payment.method === 'RAZORPAY' && order.payment.status === 'PENDING' && !duplicate) {
    const payment = await Payment.findById(order.payment.payment);
    const g = await paymentService.createGatewayOrder(payment);
    gateway = { orderId: g.id, amount: g.amount, currency: g.currency, keyId: require('../config/env').razorpay.keyId };
  }
  return created(res, { order, gateway, duplicate }, duplicate ? 'This order was already placed' : 'Order placed successfully');
});

// GET /api/orders/my
exports.myOrders = asyncHandler(async (req, res) => {
  const customer = await myCustomer(req.user);
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { customer: customer._id };
  if (ORDER_STATUSES.includes(req.query.status)) filter.orderStatus = req.query.status;
  const [rows, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  return paginated(res, rows.map((o) => withMeta(o, 'CUSTOMER')), { page, limit, total });
});

// GET /api/orders  (admin)
exports.listOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const q = req.query;
  const filter = {};
  if (ORDER_STATUSES.includes(q.status)) filter.orderStatus = q.status;
  if (q.paymentStatus) filter['payment.status'] = q.paymentStatus;
  if (q.paymentMethod) filter['payment.method'] = q.paymentMethod;
  if (q.from || q.to) {
    const { from, to } = parseRange(q, { defaultDays: 3650 });
    filter.createdAt = { $gte: from, $lte: to };
  }
  if (q.q) {
    const rx = new RegExp(escapeRegex(String(q.q).trim()), 'i');
    filter.$or = [{ orderNumber: rx }, { 'customerSnapshot.name': rx }, { 'customerSnapshot.mobile': rx }];
  }
  const [rows, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  return paginated(res, rows.map((o) => withMeta(o, 'ADMIN')), { page, limit, total });
});

// GET /api/orders/:id  (admin: any; customer: own)
exports.getOrder = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === 'CUSTOMER') filter.customer = (await myCustomer(req.user))._id;
  const order = await Order.findOne(filter).populate('payment.payment', 'paymentReference status method amount transactionId paidAt');
  if (!order) throw new ApiError(404, 'Order not found');
  const refunds = await Payment.find({ order: order._id, kind: 'REFUND' }).select('paymentReference amount status createdAt paidAt');
  return ok(res, { order: withMeta(order, req.user.role), refunds });
});

// PATCH /api/orders/:id/status  (admin)
exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.id, req.body.status, { user: req.user, note: req.body.note });
  return ok(res, { order: withMeta(order, 'ADMIN') }, `Order marked as ${order.orderStatus}`);
});

// PATCH /api/orders/:id/cancel  (admin, or the customer for their own order)
exports.cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.id, { user: req.user, reason: req.body.reason });
  return ok(res, { order: withMeta(order, req.user.role) }, 'Order cancelled');
});
