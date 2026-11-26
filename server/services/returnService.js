const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const Return = require('../models/Return');
const Payment = require('../models/Payment');
const Customer = require('../models/Customer');
const Notification = require('../models/Notification');
const BusinessSetting = require('../models/BusinessSetting');
const ApiError = require('../utils/ApiError');
const { withTx } = require('../utils/tx');
const { nextNumber } = require('../utils/sequence');
const inventoryService = require('./inventoryService');
const paymentService = require('./paymentService');

const OPEN = ['REQUESTED', 'APPROVED'];
const TRANSITIONS = { REQUESTED: ['APPROVED', 'REJECTED'], APPROVED: ['COMPLETED'] };

const linePath = (idx) => `itemsSnapshot.${idx}.returnedQuantity`;

/** Atomically reserves returnable units on a sale line (fails if it would exceed the sold quantity). */
async function reserveLine(saleId, idx, sold, qty, ctx) {
  const res = await Sale.updateOne(
    { _id: saleId, [linePath(idx)]: { $lte: sold - qty } },
    { $inc: { [linePath(idx)]: qty } },
    { session: ctx.session }
  );
  if (res.modifiedCount !== 1) throw new ApiError(409, 'Return quantity exceeds the remaining returnable quantity');
  ctx.undo(() => Sale.updateOne({ _id: saleId }, { $inc: { [linePath(idx)]: -qty } }));
}

async function releaseLine(saleId, idx, qty, ctx) {
  await Sale.updateOne({ _id: saleId, [linePath(idx)]: { $gte: qty } }, { $inc: { [linePath(idx)]: -qty } }, { session: ctx.session });
}

async function createReturn(user, body, idempotencyKey) {
  const key = idempotencyKey ? `return:${user._id}:${String(idempotencyKey).slice(0, 80)}` : undefined;
  if (key) {
    const existing = await Return.findOne({ idempotencyKey: key });
    if (existing) return { ret: existing, duplicate: true };
  }

  const sale = await Sale.findById(body.saleId);
  if (!sale) throw new ApiError(404, 'Sale not found');
  if (sale.status === 'CANCELLED') throw new ApiError(409, 'A cancelled sale cannot be returned');

  let order = null;
  if (sale.order) order = await Order.findById(sale.order);

  if (user.role === 'CUSTOMER') {
    const customer = await Customer.findOne({ user: user._id });
    if (!customer || String(sale.customer) !== String(customer._id)) throw new ApiError(404, 'Sale not found');
    if (sale.saleType !== 'ONLINE' || !order) throw new ApiError(403, 'Returns for store purchases are handled at the store');
    if (order.orderStatus !== 'DELIVERED') throw new ApiError(409, 'You can request a return only after the order is delivered');
    const settings = await BusinessSetting.getSettings();
    if (settings.returnWindowDays > 0 && order.deliveredAt) {
      const days = (Date.now() - order.deliveredAt.getTime()) / 86400000;
      if (days > settings.returnWindowDays) throw new ApiError(409, `The ${settings.returnWindowDays}-day return window for this order has ended`);
    }
  } else if (order && !['DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(order.orderStatus)) {
    throw new ApiError(409, 'An online order must be delivered before it can be returned');
  }

  // merge duplicate lines and validate against remaining returnable quantity
  const wanted = new Map();
  for (const it of body.items) wanted.set(it.lineIndex, (wanted.get(it.lineIndex) || 0) + it.quantity);

  const returnedItems = [];
  for (const [idx, qty] of wanted) {
    const line = sale.itemsSnapshot[idx];
    if (!line) throw new ApiError(400, 'Invalid product selected for return');
    const remaining = line.quantity - (line.returnedQuantity || 0);
    if (qty > remaining) {
      throw new ApiError(409, remaining === 0
        ? `${line.productName} has already been fully returned`
        : `Only ${remaining} unit(s) of ${line.productName} can still be returned`);
    }
    returnedItems.push({
      item: line.item,
      lineIndex: idx,
      productName: line.productName,
      itemId: line.itemId,
      sku: line.sku,
      soldQuantity: line.quantity,
      quantity: qty,
      // refund is derived from the ORIGINAL sale snapshot (discounts and tax included), never from client input
      refundAmount: Math.round((line.total * qty) / line.quantity),
    });
  }
  const refundAmount = returnedItems.reduce((a, r) => a + r.refundAmount, 0);
  const returnNumber = await nextNumber('return', 'RET');
  const returnId = new mongoose.Types.ObjectId();

  try {
    const ret = await withTx(async (ctx) => {
      for (const r of returnedItems) await reserveLine(sale._id, r.lineIndex, r.soldQuantity, r.quantity, ctx);

      const doc = new Return({
        _id: returnId,
        returnNumber,
        sale: sale._id,
        order: sale.order,
        invoiceNumber: sale.invoiceNumber,
        customer: sale.customer,
        customerName: sale.customerSnapshot && sale.customerSnapshot.name,
        returnedItems,
        refundAmount,
        reason: body.reason,
        restock: body.restock !== undefined ? body.restock : true,
        status: 'REQUESTED',
        statusHistory: [{ status: 'REQUESTED', by: user._id, at: new Date() }],
        requestedBy: user._id,
        idempotencyKey: key,
      });
      await doc.save({ session: ctx.session });
      ctx.track(Return, doc._id);

      if (order && order.orderStatus === 'DELIVERED') {
        await Order.updateOne(
          { _id: order._id, orderStatus: 'DELIVERED' },
          { $set: { orderStatus: 'RETURN_REQUESTED' }, $push: { statusHistory: { status: 'RETURN_REQUESTED', note: `Return ${returnNumber}`, changedBy: user._id, at: new Date() } } },
          { session: ctx.session }
        );
      }
      return doc;
    });

    Notification.create({
      forRole: 'ADMIN',
      kind: 'RETURN',
      title: `Return requested: ${returnNumber}`,
      message: `Invoice ${sale.invoiceNumber}`,
      refType: 'Return',
      refId: ret._id,
    }).catch(() => {});
    return { ret, duplicate: false };
  } catch (err) {
    if (key && err && err.code === 11000 && String(err.message).includes('idempotencyKey')) {
      const existing = await Return.findOne({ idempotencyKey: key });
      if (existing) return { ret: existing, duplicate: true };
    }
    throw err;
  }
}

async function revertOrderIfNoOpenReturns(ret, ctx, note) {
  if (!ret.order) return;
  const open = await Return.countDocuments({ sale: ret.sale, status: { $in: OPEN }, _id: { $ne: ret._id } }).session(ctx.session);
  if (open === 0) {
    await Order.updateOne(
      { _id: ret.order, orderStatus: 'RETURN_REQUESTED' },
      { $set: { orderStatus: 'DELIVERED' }, $push: { statusHistory: { status: 'DELIVERED', note, at: new Date() } } },
      { session: ctx.session }
    );
  }
}

/** REQUESTED -> APPROVED | REJECTED, APPROVED -> COMPLETED. Each transition can happen only once. */
async function updateStatus(returnId, status, { user, restock }) {
  const ret = await Return.findById(returnId);
  if (!ret) throw new ApiError(404, 'Return not found');
  if (!(TRANSITIONS[ret.status] || []).includes(status)) {
    throw new ApiError(409, `A return that is ${ret.status} cannot be changed to ${status}`);
  }

  await withTx(async (ctx) => {
    const set = { status };
    if (status === 'APPROVED') set.approvedBy = user._id;
    if (restock !== undefined && status !== 'REJECTED') set.restock = restock;
    if (status === 'COMPLETED') set.completedAt = new Date();

    const upd = await Return.findOneAndUpdate(
      { _id: ret._id, status: ret.status },
      { $set: set, $push: { statusHistory: { status, by: user._id, at: new Date() } } },
      { new: true, session: ctx.session }
    );
    if (!upd) throw new ApiError(409, 'This return was already processed');
    ctx.undo(() => Return.updateOne({ _id: ret._id }, { $set: { status: ret.status }, $pop: { statusHistory: 1 } }));

    if (status === 'REJECTED') {
      for (const r of upd.returnedItems) await releaseLine(upd.sale, r.lineIndex, r.quantity, ctx);
      await revertOrderIfNoOpenReturns(upd, ctx, `Return ${upd.returnNumber} rejected`);
      return;
    }
    if (status !== 'COMPLETED') return;

    // 1) restock (only when chosen) - one movement per product
    if (upd.restock) {
      const perItem = new Map();
      upd.returnedItems.forEach((r) => perItem.set(String(r.item), (perItem.get(String(r.item)) || 0) + r.quantity));
      for (const [itemId, qty] of perItem) {
        await inventoryService.addStock(
          itemId,
          qty,
          { movementType: 'RETURN_IN', referenceType: 'RETURN', referenceId: upd._id, reason: `Return ${upd.returnNumber}`, userId: user._id },
          ctx
        );
      }
    }

    // 2) refund record (PENDING until confirmed) - only if the sale was actually paid
    const sale = await Sale.findById(upd.sale).session(ctx.session);
    const parent = sale.payment && sale.payment.payment ? await Payment.findById(sale.payment.payment).session(ctx.session) : null;
    if (parent && ['SUCCESS', 'PARTIALLY_REFUNDED'].includes(parent.status) && upd.refundAmount > 0) {
      const refund = await paymentService.createRefund(parent, upd.refundAmount, { returnId: upd._id, reason: `Return ${upd.returnNumber}`, userId: user._id }, ctx);
      if (refund) await Return.updateOne({ _id: upd._id }, { $set: { refundPayment: refund._id } }, { session: ctx.session });
    }

    // 3) sale + order status
    const fully = sale.itemsSnapshot.every((l) => (l.returnedQuantity || 0) >= l.quantity);
    await Sale.updateOne({ _id: sale._id }, { $set: { status: fully ? 'RETURNED' : 'PARTIALLY_RETURNED' } }, { session: ctx.session });
    if (upd.order) {
      if (fully) {
        await Order.updateOne(
          { _id: upd.order, orderStatus: { $in: ['RETURN_REQUESTED', 'DELIVERED'] } },
          { $set: { orderStatus: 'RETURNED' }, $push: { statusHistory: { status: 'RETURNED', note: `Return ${upd.returnNumber} completed`, at: new Date() } } },
          { session: ctx.session }
        );
      } else {
        await revertOrderIfNoOpenReturns(upd, ctx, `Return ${upd.returnNumber} completed (partial)`);
      }
    }
  });

  return Return.findById(ret._id);
}

module.exports = { createReturn, updateStatus };
