const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Address = require('../models/Address');
const Order = require('../models/Order');
const Sale = require('../models/Sale');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const BusinessSetting = require('../models/BusinessSetting');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');
const { withTx } = require('../utils/tx');
const { nextNumber } = require('../utils/sequence');
const { canTransition, canCancel } = require('../utils/orderStatus');
const billing = require('./billingService');
const offerService = require('./offerService');
const inventoryService = require('./inventoryService');
const invoiceService = require('./invoiceService');
const paymentService = require('./paymentService');
const { ensureCustomerForUser } = require('./customerService');

/** Price/stock/coupon quote for the cart page. Works for guests too. */
async function quote(user, body) {
  const settings = await BusinessSetting.getSettings();
  let customerId;
  if (user && user.role === 'CUSTOMER') {
    const c = await Customer.findOne({ user: user._id });
    customerId = c ? c._id : undefined;
  }
  const q = await billing.buildQuote({
    items: body.items,
    couponCode: body.couponCode,
    customerId,
    manualDiscountPercent: 0,
    maxManualPercent: 0,
    channel: 'ONLINE',
    settings,
  });
  return billing.presentQuote(q);
}

async function resolveShipping(customer, body) {
  if (body.addressId) {
    const a = await Address.findOne({ _id: body.addressId, customer: customer._id });
    if (!a) throw new ApiError(404, 'Delivery address not found');
    return { name: a.name, mobile: a.mobile, email: customer.email, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode };
  }
  const s = body.shipping || {};
  const required = ['name', 'mobile', 'line1', 'city', 'state', 'pincode'];
  const missing = required.filter((k) => !s[k]);
  if (missing.length) throw new ApiError(400, 'Please provide a complete delivery address');
  return { name: s.name, mobile: s.mobile, email: s.email || customer.email, line1: s.line1, line2: s.line2, city: s.city, state: s.state, pincode: s.pincode };
}

/**
 * Checkout. Stock policy (one consistent policy): stock is DEDUCTED when the order is placed and
 * restored if the order is cancelled. The invoice is generated at placement.
 */
async function placeOrder(user, body, idempotencyKey) {
  const key = idempotencyKey ? `order:${user._id}:${String(idempotencyKey).slice(0, 80)}` : undefined;
  if (key) {
    const existing = await Order.findOne({ idempotencyKey: key });
    if (existing) return { order: existing, duplicate: true };
  }

  const settings = await BusinessSetting.getSettings();
  const customer = await ensureCustomerForUser(user);
  if (customer.status !== 'ACTIVE') throw new ApiError(403, 'Your account is inactive');

  const method = body.payment && body.payment.method;
  if (!settings.paymentMethods.online.includes(method)) throw new ApiError(400, `${method} is not available for online orders`);
  if (method === 'RAZORPAY' && !config.razorpay.enabled) throw new ApiError(400, 'Razorpay is not available right now');

  const shipping = await resolveShipping(customer, body);
  const q = await billing.buildQuote({
    items: body.items,
    couponCode: body.couponCode,
    customerId: customer._id,
    manualDiscountPercent: 0,
    maxManualPercent: 0,
    channel: 'ONLINE',
    settings,
  });

  const saleId = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();
  const invoiceNumber = await nextNumber('invoice', settings.invoicePrefix);
  const orderNumber = await nextNumber('order', settings.orderPrefix);
  const paymentReference = await nextNumber('payment', 'PAY');
  const snapshot = billing.customerSnapshot(customer);
  const lines = q.rows.map(billing.toLineSnapshot);

  try {
    const order = await withTx(async (ctx) => {
      if (q.offer) await offerService.consumeOffer(q.offer._id, ctx);

      await inventoryService.deductStock(
        q.needs,
        { referenceType: 'SALE', referenceId: saleId, userId: user._id, reason: `Online order ${orderNumber}` },
        ctx
      );

      const payment = new Payment({
        paymentReference,
        kind: 'PAYMENT',
        sale: saleId,
        order: orderId,
        customer: customer._id,
        amount: q.totals.grandTotal,
        method,
        status: 'PENDING', // COD/UPI are collected later; Razorpay only after verified confirmation
        createdBy: user._id,
      });
      await payment.save({ session: ctx.session });
      ctx.track(Payment, payment._id);

      const paySummary = { method, status: 'PENDING', amountPaid: 0, payment: payment._id };
      const common = {
        customer: customer._id,
        customerSnapshot: snapshot,
        itemsSnapshot: lines,
        shippingAddressSnapshot: shipping,
        subtotal: q.totals.subtotal,
        discount: q.totals.discount,
        tax: q.totals.tax,
        deliveryCharge: q.totals.deliveryCharge,
        grandTotal: q.totals.grandTotal,
        couponCode: q.offer ? q.offer.couponCode : undefined,
        offer: q.offer ? q.offer._id : undefined,
        payment: paySummary,
      };

      const orderDoc = new Order({
        _id: orderId,
        orderNumber,
        ...common,
        orderStatus: 'PENDING',
        statusHistory: [{ status: 'PENDING', note: 'Order placed', changedBy: user._id, at: new Date() }],
        sale: saleId,
        idempotencyKey: key,
      });
      await orderDoc.save({ session: ctx.session });
      ctx.track(Order, orderDoc._id);

      const saleDoc = new Sale({
        _id: saleId,
        invoiceNumber,
        saleType: 'ONLINE',
        ...common,
        order: orderId,
        orderNumber,
        status: 'COMPLETED',
      });
      await saleDoc.save({ session: ctx.session });
      ctx.track(Sale, saleDoc._id);

      const invoice = invoiceService.buildInvoice(saleDoc, settings);
      await invoice.save({ session: ctx.session });
      ctx.track(Invoice, invoice._id);

      await Cart.deleteOne({ user: user._id }, { session: ctx.session });
      return orderDoc;
    });

    inventoryService.checkLowStock(q.needs.map((n) => n.item._id));
    Notification.create({
      forRole: 'ADMIN',
      kind: 'ORDER',
      title: `New order ${orderNumber}`,
      message: `${customer.name} placed an order.`,
      refType: 'Order',
      refId: order._id,
    }).catch(() => {});
    return { order, duplicate: false };
  } catch (err) {
    if (key && err && err.code === 11000 && String(err.message).includes('idempotencyKey')) {
      const existing = await Order.findOne({ idempotencyKey: key });
      if (existing) return { order: existing, duplicate: true };
    }
    throw err;
  }
}

/** Admin: forward status flow only; every transition is validated and recorded. */
async function updateStatus(orderId, nextStatus, { user, note }) {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (nextStatus === 'CANCELLED') throw new ApiError(400, 'Use the cancel action to cancel an order');
  if (!canTransition(order.orderStatus, nextStatus)) {
    throw new ApiError(409, `An order that is ${order.orderStatus} cannot be changed to ${nextStatus}`);
  }
  const set = { orderStatus: nextStatus };
  if (nextStatus === 'DELIVERED') set.deliveredAt = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, orderStatus: order.orderStatus },
    { $set: set, $push: { statusHistory: { status: nextStatus, note, changedBy: user._id, at: new Date() } } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This order was just updated by someone else. Please refresh.');

  // Cash on delivery is collected when the order is delivered
  if (nextStatus === 'DELIVERED' && order.payment.method === 'COD' && order.payment.status === 'PENDING') {
    await paymentService.markSuccess(order.payment.payment, { transactionId: `COD-${order.orderNumber}` });
  }
  return Order.findById(order._id);
}

/** Cancels an order: restores stock, releases the coupon and records/refunds the payment. */
async function cancelOrder(orderId, { user, reason }) {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (user.role === 'CUSTOMER') {
    const c = await Customer.findOne({ user: user._id });
    if (!c || String(order.customer) !== String(c._id)) throw new ApiError(404, 'Order not found');
  }
  if (order.orderStatus === 'DELIVERED' || order.orderStatus === 'RETURN_REQUESTED' || order.orderStatus === 'RETURNED') {
    throw new ApiError(409, 'A delivered order cannot be cancelled. Please request a return instead.');
  }
  if (!canCancel(order.orderStatus, user.role)) {
    throw new ApiError(409, `This order cannot be cancelled while it is ${order.orderStatus}`);
  }

  const previous = order.orderStatus;
  await withTx(async (ctx) => {
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: previous },
      { $set: { orderStatus: 'CANCELLED' }, $push: { statusHistory: { status: 'CANCELLED', note: reason || 'Order cancelled', changedBy: user._id, at: new Date() } } },
      { new: true, session: ctx.session }
    );
    if (!updated) throw new ApiError(409, 'This order was just updated. Please refresh.');
    ctx.undo(() => Order.updateOne({ _id: order._id }, { $set: { orderStatus: previous }, $pop: { statusHistory: 1 } }));

    await Sale.updateOne({ _id: order.sale }, { $set: { status: 'CANCELLED' } }, { session: ctx.session });
    ctx.undo(() => Sale.updateOne({ _id: order.sale }, { $set: { status: 'COMPLETED' } }));

    // Stock was deducted at placement -> restore it (one movement per product)
    const perItem = new Map();
    order.itemsSnapshot.forEach((l) => perItem.set(String(l.item), (perItem.get(String(l.item)) || 0) + l.quantity));
    for (const [itemId, qty] of perItem) {
      await inventoryService.addStock(
        itemId,
        qty,
        { movementType: 'RETURN_IN', referenceType: 'ORDER_CANCEL', referenceId: order._id, reason: `Order ${order.orderNumber} cancelled`, userId: user._id },
        ctx
      );
    }
    if (order.offer) await offerService.releaseOffer(order.offer, ctx);

    const payment = await Payment.findById(order.payment.payment).session(ctx.session);
    if (payment) {
      if (payment.status === 'SUCCESS') {
        // refunds are recorded separately and are only SUCCESS once confirmed
        await paymentService.createRefund(payment, payment.amount, { reason: 'Order cancelled', userId: user._id }, ctx);
      } else if (payment.status === 'PENDING') {
        payment.status = 'FAILED';
        payment.notes = 'Order cancelled before payment';
        await payment.save({ session: ctx.session });
        await paymentService.syncSummary(payment, { status: 'FAILED' }, ctx.session);
      }
    }
  });
  return Order.findById(order._id);
}

module.exports = { quote, placeOrder, updateStatus, cancelOrder };
