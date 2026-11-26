const Payment = require('../models/Payment');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, paginated } = require('../utils/response');
const { parsePagination, escapeRegex } = require('../utils/helpers');
const { parseRange } = require('../utils/date');
const paymentService = require('../services/paymentService');

const POPULATE = [
  { path: 'sale', select: 'invoiceNumber saleType' },
  { path: 'order', select: 'orderNumber' },
  { path: 'customer', select: 'name mobile customerCode' },
];

// GET /api/payments (admin)
exports.listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const q = req.query;
  const filter = {};
  if (q.kind) filter.kind = q.kind;
  if (q.status) filter.status = q.status;
  if (q.method) filter.method = q.method;
  if (q.from || q.to) {
    const { from, to } = parseRange(q, { defaultDays: 3650 });
    filter.createdAt = { $gte: from, $lte: to };
  }
  if (q.q) filter.$or = [{ paymentReference: new RegExp(escapeRegex(q.q), 'i') }, { transactionId: new RegExp(escapeRegex(q.q), 'i') }];
  const [items, total] = await Promise.all([
    Payment.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

exports.getPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id).populate(POPULATE);
  if (!payment) throw new ApiError(404, 'Payment not found');
  const refunds = payment.kind === 'PAYMENT' ? await Payment.find({ refundOf: payment._id }) : [];
  return ok(res, { payment, refunds });
});

// POST /api/payments/:id/collect  (admin) - COD cash received / manual UPI confirmation
exports.collect = asyncHandler(async (req, res) => {
  const { payment, duplicate } = await paymentService.collectManually(req.params.id, { transactionId: req.body.transactionId });
  return ok(res, { payment, duplicate }, duplicate ? 'Payment was already collected' : 'Payment recorded as collected');
});

// POST /api/payments/:id/confirm-refund (admin) - only after the refund was really paid out
exports.confirmRefund = asyncHandler(async (req, res) => {
  const { refund, duplicate } = await paymentService.confirmRefund(req.params.id, { transactionId: req.body.transactionId });
  return ok(res, { refund, duplicate }, duplicate ? 'Refund was already confirmed' : 'Refund confirmed');
});

// POST /api/payments/verify  (customer, after the Razorpay checkout) - signature is verified on the server
exports.verify = asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!orderId || !paymentId || !signature) throw new ApiError(400, 'Invalid payment reference');
  const payment = await Payment.findOne({ gatewayOrderId: orderId, kind: 'PAYMENT' });
  if (!payment) throw new ApiError(400, 'Invalid payment reference');
  if (req.user.role === 'CUSTOMER') {
    const c = await Customer.findOne({ user: req.user._id });
    if (!c || String(payment.customer) !== String(c._id)) throw new ApiError(404, 'Payment not found');
  }
  if (!paymentService.verifyCheckoutSignature(orderId, paymentId, signature)) {
    await paymentService.markFailed(payment._id, 'Signature verification failed');
    throw new ApiError(400, 'Payment verification failed');
  }
  const { payment: updated, duplicate } = await paymentService.markSuccess(payment._id, { transactionId: paymentId, gatewayReference: paymentId });
  return ok(res, { payment: updated, duplicate }, 'Payment verified');
});

// POST /api/payments/webhook  (Razorpay -> server). Needs the RAW body (see app.js).
exports.webhook = asyncHandler(async (req, res) => {
  const signature = req.get('x-razorpay-signature');
  const raw = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : null);
  if (!raw || !paymentService.verifyWebhookSignature(raw, signature)) throw new ApiError(400, 'Invalid webhook signature');
  const event = JSON.parse(raw.toString('utf8'));
  const result = await paymentService.handleWebhookEvent(event);
  return ok(res, { result }, 'Webhook processed');
});
