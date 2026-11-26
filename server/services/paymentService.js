const crypto = require('crypto');
const Payment = require('../models/Payment');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');
const { nextNumber } = require('../utils/sequence');

const safeEqual = (a, b) => {
  const A = Buffer.from(String(a || ''));
  const B = Buffer.from(String(b || ''));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
};

/** Mirrors the payment state onto the Sale / Order summary so lists never need a join. */
async function syncSummary(payment, { status, amountPaid, paidAt, transactionReference }, session = null) {
  const set = {};
  if (status) set['payment.status'] = status;
  if (amountPaid !== undefined) set['payment.amountPaid'] = amountPaid;
  if (paidAt) set['payment.paidAt'] = paidAt;
  if (transactionReference) set['payment.transactionReference'] = transactionReference;
  if (!Object.keys(set).length) return;
  if (payment.sale) await Sale.updateOne({ _id: payment.sale }, { $set: set }, { session });
  if (payment.order) await Order.updateOne({ _id: payment.order }, { $set: set }, { session });
}

/** Idempotent: a payment can be marked paid only once (PENDING -> SUCCESS). */
async function markSuccess(paymentId, { transactionId, gatewayReference } = {}) {
  const set = { status: 'SUCCESS', paidAt: new Date() };
  if (transactionId) set.transactionId = transactionId;
  if (gatewayReference) set.gatewayReference = gatewayReference;

  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, kind: 'PAYMENT', status: 'PENDING' },
    { $set: set },
    { new: true }
  );
  if (!payment) {
    const existing = await Payment.findById(paymentId);
    if (!existing || existing.kind !== 'PAYMENT') throw new ApiError(404, 'Payment not found');
    if (['SUCCESS', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(existing.status)) return { payment: existing, duplicate: true };
    throw new ApiError(409, `Payment is ${existing.status} and cannot be marked as paid`);
  }
  await syncSummary(payment, {
    status: 'SUCCESS',
    amountPaid: payment.amount,
    paidAt: payment.paidAt,
    transactionReference: transactionId || gatewayReference,
  });
  return { payment, duplicate: false };
}

async function markFailed(paymentId, note) {
  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, kind: 'PAYMENT', status: 'PENDING' },
    { $set: { status: 'FAILED', notes: note } },
    { new: true }
  );
  if (payment) await syncSummary(payment, { status: 'FAILED' });
  return payment;
}

/** Manual collection (COD cash handed over, UPI/other verified by admin). Gateway payments are never forced. */
async function collectManually(paymentId, { transactionId }) {
  const existing = await Payment.findById(paymentId);
  if (!existing || existing.kind !== 'PAYMENT') throw new ApiError(404, 'Payment not found');
  if (existing.method === 'RAZORPAY') throw new ApiError(400, 'Razorpay payments are confirmed automatically by the gateway');
  return markSuccess(paymentId, { transactionId });
}

// ---------------- Razorpay (optional) ----------------
function requireRazorpay() {
  if (!config.razorpay.enabled) throw new ApiError(503, 'Razorpay is not configured on this server');
}

async function createGatewayOrder(payment) {
  requireRazorpay();
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify({ amount: payment.amount, currency: 'INR', receipt: payment.paymentReference }),
  });
  if (!res.ok) throw new ApiError(502, 'Could not start the payment with Razorpay. Please try again.');
  const data = await res.json();
  payment.gatewayOrderId = data.id;
  await payment.save();
  return data;
}

function verifyCheckoutSignature(orderId, paymentId, signature) {
  requireRazorpay();
  const expected = crypto.createHmac('sha256', config.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}

function verifyWebhookSignature(rawBody, signature) {
  if (!config.razorpay.webhookSecret) throw new ApiError(503, 'Razorpay webhook is not configured');
  const expected = crypto.createHmac('sha256', config.razorpay.webhookSecret).update(rawBody || '').digest('hex');
  return safeEqual(expected, signature);
}

async function handleWebhookEvent(event) {
  const type = event && event.event;
  if (type === 'payment.captured' || type === 'order.paid') {
    const entity = event.payload && event.payload.payment && event.payload.payment.entity;
    if (!entity) return 'ignored';
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id, kind: 'PAYMENT' });
    if (!payment) return 'unknown-payment';
    if (Number(entity.amount) !== payment.amount) return 'amount-mismatch';
    const { duplicate } = await markSuccess(payment._id, { transactionId: entity.id, gatewayReference: entity.id });
    return duplicate ? 'duplicate' : 'processed';
  }
  if (type === 'payment.failed') {
    const entity = event.payload && event.payload.payment && event.payload.payment.entity;
    if (!entity) return 'ignored';
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id, kind: 'PAYMENT' });
    if (payment) await markFailed(payment._id, 'Payment failed at gateway');
    return 'processed';
  }
  return 'ignored';
}

// ---------------- Refunds ----------------
/** Records a refund request (PENDING). It is only SUCCESS after confirmRefund(). */
async function createRefund(parent, amount, { returnId, reason, userId }, ctx) {
  const existingAgg = await Payment.aggregate([
    { $match: { refundOf: parent._id, kind: 'REFUND', status: { $in: ['PENDING', 'SUCCESS'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]).session(ctx.session);
  const already = existingAgg[0] ? existingAgg[0].total : 0;
  const refundable = Math.max(0, Math.min(amount, parent.amount - already));
  if (refundable <= 0) return null;

  const refund = new Payment({
    paymentReference: await nextNumber('payment', 'PAY'),
    kind: 'REFUND',
    sale: parent.sale,
    order: parent.order,
    returnRef: returnId,
    refundOf: parent._id,
    customer: parent.customer,
    amount: refundable,
    method: parent.method,
    status: 'PENDING',
    notes: reason,
    createdBy: userId,
  });
  await refund.save({ session: ctx.session });
  ctx.track(Payment, refund._id);
  return refund;
}

/** Marks a refund as confirmed (only once) and updates the original payment to REFUNDED / PARTIALLY_REFUNDED. */
async function confirmRefund(refundId, { transactionId, gatewayReference } = {}) {
  const set = { status: 'SUCCESS', paidAt: new Date() };
  if (transactionId) set.transactionId = transactionId;
  if (gatewayReference) set.gatewayReference = gatewayReference;

  const refund = await Payment.findOneAndUpdate({ _id: refundId, kind: 'REFUND', status: 'PENDING' }, { $set: set }, { new: true });
  if (!refund) {
    const existing = await Payment.findById(refundId);
    if (!existing || existing.kind !== 'REFUND') throw new ApiError(404, 'Refund not found');
    if (existing.status === 'SUCCESS') return { refund: existing, duplicate: true };
    throw new ApiError(409, `Refund is ${existing.status} and cannot be confirmed`);
  }
  const parent = await Payment.findById(refund.refundOf);
  const agg = await Payment.aggregate([
    { $match: { refundOf: parent._id, kind: 'REFUND', status: 'SUCCESS' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const total = agg[0] ? agg[0].total : 0;
  parent.status = total >= parent.amount ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
  await parent.save();
  await syncSummary(parent, { status: parent.status });
  return { refund, duplicate: false };
}

module.exports = {
  syncSummary,
  markSuccess,
  markFailed,
  collectManually,
  createGatewayOrder,
  verifyCheckoutSignature,
  verifyWebhookSignature,
  handleWebhookEvent,
  createRefund,
  confirmRefund,
};
