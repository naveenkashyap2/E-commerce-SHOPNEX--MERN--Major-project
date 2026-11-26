const Item = require('../models/Item');
const StockHistory = require('../models/StockHistory');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

async function recordHistory(ctx, { item, movementType, quantity, previousStock, newStock, referenceType, referenceId, reason, userId }) {
  const hist = new StockHistory({
    item,
    movementType,
    quantity,
    previousStock,
    newStock,
    referenceType: referenceType || 'MANUAL',
    referenceId,
    reason,
    createdBy: userId,
  });
  await hist.save({ session: ctx.session });
  ctx.track(StockHistory, hist._id);
  return hist;
}

/**
 * Atomically deducts stock. `needs` = [{ item: ItemDoc, quantity }].
 * The conditional update (stock >= quantity) makes overselling impossible even under concurrency.
 */
async function deductStock(needs, { referenceType, referenceId, userId, reason, movementType = 'SALE_OUT' }, ctx) {
  for (const { item, quantity } of needs) {
    const updated = await Item.findOneAndUpdate(
      { _id: item._id, stock: { $gte: quantity }, status: 'ACTIVE' },
      { $inc: { stock: -quantity } },
      { new: true, session: ctx.session }
    );
    if (!updated) throw new ApiError(409, `Insufficient stock for ${item.productName}. Please refresh and try again.`);
    ctx.undo(() => Item.updateOne({ _id: item._id }, { $inc: { stock: quantity } }));
    await recordHistory(ctx, {
      item: item._id,
      movementType,
      quantity,
      previousStock: updated.stock + quantity,
      newStock: updated.stock,
      referenceType,
      referenceId,
      reason,
      userId,
    });
  }
}

/** Adds stock (purchase, return, adjustment-in, cancellation). */
async function addStock(itemId, quantity, { movementType, referenceType, referenceId, reason, userId }, ctx) {
  const updated = await Item.findOneAndUpdate(
    { _id: itemId },
    { $inc: { stock: quantity } },
    { new: true, session: ctx.session }
  );
  if (!updated) throw new ApiError(404, 'Product not found');
  ctx.undo(() => Item.updateOne({ _id: itemId }, { $inc: { stock: -quantity } }));
  await recordHistory(ctx, {
    item: updated._id,
    movementType,
    quantity,
    previousStock: updated.stock - quantity,
    newStock: updated.stock,
    referenceType,
    referenceId,
    reason,
    userId,
  });
  return updated;
}

/** Manual stock-out (adjustment). Never allows negative stock. */
async function removeStock(itemId, quantity, { movementType = 'ADJUSTMENT_OUT', referenceType, referenceId, reason, userId }, ctx) {
  const updated = await Item.findOneAndUpdate(
    { _id: itemId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } },
    { new: true, session: ctx.session }
  );
  if (!updated) {
    const exists = await Item.exists({ _id: itemId });
    if (!exists) throw new ApiError(404, 'Product not found');
    throw new ApiError(409, 'Stock cannot go below zero');
  }
  ctx.undo(() => Item.updateOne({ _id: itemId }, { $inc: { stock: quantity } }));
  await recordHistory(ctx, {
    item: updated._id,
    movementType,
    quantity,
    previousStock: updated.stock + quantity,
    newStock: updated.stock,
    referenceType,
    referenceId,
    reason,
    userId,
  });
  return updated;
}

/** After a stock decrease, raise one unread low-stock notification per product (non-critical). */
async function checkLowStock(itemIds = []) {
  try {
    const items = await Item.find({ _id: { $in: itemIds }, status: 'ACTIVE', $expr: { $lte: ['$stock', '$minimumStock'] } });
    for (const it of items) {
      await Notification.findOneAndUpdate(
        { kind: 'LOW_STOCK', refId: it._id, read: false },
        {
          $setOnInsert: {
            forRole: 'ADMIN',
            kind: 'LOW_STOCK',
            title: `Low stock: ${it.productName}`,
            message: `${it.itemId} has ${it.stock} unit(s) left (minimum ${it.minimumStock}).`,
            refType: 'Item',
            refId: it._id,
            read: false,
          },
        },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error('[inventory] low-stock check failed:', err.message);
  }
}

module.exports = { deductStock, addStock, removeStock, checkLowStock, recordHistory };
