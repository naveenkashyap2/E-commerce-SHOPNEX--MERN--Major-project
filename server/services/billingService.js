const mongoose = require('mongoose');
const Item = require('../models/Item');
const Customer = require('../models/Customer');
const Counter = require('../models/Counter');
const Sale = require('../models/Sale');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const BusinessSetting = require('../models/BusinessSetting');
const ApiError = require('../utils/ApiError');
const { isValidObjectId } = require('../utils/helpers');
const { withTx } = require('../utils/tx');
const { nextNumber } = require('../utils/sequence');
const pricing = require('./pricingService');
const offerService = require('./offerService');
const inventoryService = require('./inventoryService');
const invoiceService = require('./invoiceService');

const customerSnapshot = (c) => ({
  customerCode: c.customerCode,
  name: c.name,
  mobile: c.mobile,
  email: c.email,
  address: c.address,
  city: c.city,
  state: c.state,
  pincode: c.pincode,
});

const toLineSnapshot = (r) => ({
  item: r.item,
  productName: r.productName,
  itemId: r.itemId,
  sku: r.sku,
  brand: r.brand,
  categoryName: r.categoryName,
  size: r.size,
  color: r.color,
  quantity: r.quantity,
  unitPrice: r.unitPrice,
  grossAmount: r.grossAmount,
  itemDiscount: r.itemDiscount,
  couponDiscount: r.couponDiscount,
  manualDiscount: r.manualDiscount,
  discount: r.discount,
  taxRate: r.taxRate,
  taxableAmount: r.taxableAmount,
  tax: r.tax,
  total: r.total,
  returnedQuantity: 0,
});

/**
 * The single place where prices, stock, coupons, discounts and taxes are computed.
 * Nothing the client sends (prices, totals, discounts) is ever trusted.
 */
async function buildQuote({ items, couponCode, customerId, manualDiscountPercent = 0, maxManualPercent = 0, channel, settings }) {
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Add at least one product');

  const merged = new Map();
  for (const l of items) {
    if (!isValidObjectId(String(l.itemId))) throw new ApiError(400, 'Invalid product in the list');
    const quantity = Number(l.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) throw new ApiError(400, 'Quantity must be a whole number of at least 1');
    const key = `${l.itemId}|${l.size || ''}|${l.color || ''}`;
    const prev = merged.get(key);
    if (prev) prev.quantity += quantity;
    else merged.set(key, { itemId: String(l.itemId), quantity, size: l.size || undefined, color: l.color || undefined });
  }
  const requests = [...merged.values()];

  const ids = [...new Set(requests.map((r) => r.itemId))];
  const docs = await Item.find({ _id: { $in: ids } }).populate('category', 'categoryName status');
  const byId = new Map(docs.map((d) => [String(d._id), d]));

  const needs = new Map();
  const lines = requests.map((req) => {
    const item = byId.get(req.itemId);
    if (!item) throw new ApiError(400, 'A product in your list no longer exists');
    if (item.status !== 'ACTIVE') throw new ApiError(400, `${item.productName} is no longer available`);
    if (!item.category || item.category.status !== 'ACTIVE') throw new ApiError(400, `${item.productName} is currently unavailable`);
    if (req.size && item.sizes.length && !item.sizes.includes(req.size)) throw new ApiError(400, `Invalid size for ${item.productName}`);
    if (req.color && item.colors.length && !item.colors.includes(req.color)) throw new ApiError(400, `Invalid color for ${item.productName}`);
    if (channel === 'ONLINE') {
      if (item.sizes.length && !req.size) throw new ApiError(400, `Select a size for ${item.productName}`);
      if (item.colors.length && !req.color) throw new ApiError(400, `Select a color for ${item.productName}`);
    }
    const need = needs.get(req.itemId) || { item, quantity: 0 };
    need.quantity += req.quantity;
    needs.set(req.itemId, need);
    return {
      item: item._id,
      categoryId: item.category._id,
      productName: item.productName,
      itemId: item.itemId,
      sku: item.sku,
      brand: item.brand,
      categoryName: item.category.categoryName,
      size: req.size,
      color: req.color,
      quantity: req.quantity,
      unitPrice: item.sellingPrice,
      discountPercent: item.discount,
      taxRate: item.taxRate,
    };
  });

  for (const n of needs.values()) {
    if (n.quantity > n.item.stock) {
      throw new ApiError(409, n.item.stock === 0 ? `${n.item.productName} is out of stock` : `Only ${n.item.stock} unit(s) of ${n.item.productName} available`);
    }
  }

  let offer = null;
  if (couponCode) {
    if (channel === 'POS' && !settings.allowCouponsOnPOS) throw new ApiError(400, 'Coupons are not enabled for counter billing');
    offer = await offerService.findValidOffer(couponCode, { customerId });
  }

  const manualPct = Number(manualDiscountPercent) || 0;
  if (manualPct > maxManualPercent) {
    throw new ApiError(403, `You can give a maximum manual discount of ${maxManualPercent}%`);
  }

  const { rows, totals } = pricing.calculate({
    lines,
    offer,
    manualDiscountPercent: manualPct,
    delivery: channel === 'ONLINE' ? { charge: settings.deliveryCharge, freeAbove: settings.freeDeliveryThreshold } : {},
    taxEnabled: settings.taxEnabled,
  });

  return { rows, totals, offer, needs: [...needs.values()], manualDiscountPercent: manualPct };
}

/** Client-safe view of a quote. */
function presentQuote(q) {
  return {
    lines: q.rows.map((r) => ({
      itemId: String(r.item),
      itemCode: r.itemId,
      productName: r.productName,
      sku: r.sku,
      size: r.size,
      color: r.color,
      quantity: r.quantity,
      unitPrice: r.unitPrice,
      discount: r.discount,
      tax: r.tax,
      total: r.total,
    })),
    totals: q.totals,
    coupon: q.offer ? { couponCode: q.offer.couponCode, name: q.offer.name, discount: q.totals.couponDiscount } : null,
    manualDiscountPercent: q.manualDiscountPercent,
  };
}

const maxManualFor = (user, settings) => (user.role === 'ADMIN' ? 100 : settings.maxSellerDiscountPercent);

async function resolveCounter(user, counterId) {
  let counter;
  if (user.role === 'SELLER') {
    counter = await Counter.findOne({ assignedSeller: user._id });
    if (!counter) throw new ApiError(403, 'No counter is assigned to you. Please contact the admin.');
  } else {
    if (!counterId) throw new ApiError(400, 'Select a counter to bill from');
    counter = await Counter.findById(counterId);
    if (!counter) throw new ApiError(404, 'Counter not found');
  }
  if (counter.status !== 'ACTIVE') throw new ApiError(409, 'This counter is inactive and cannot generate bills');
  return counter;
}

async function resolveCustomer(customerId) {
  const customer = await Customer.findById(customerId);
  if (!customer) throw new ApiError(404, 'Customer not found. Select or create a customer first.');
  if (customer.status !== 'ACTIVE') throw new ApiError(409, 'This customer is inactive');
  return customer;
}

async function previewPos(user, body) {
  const settings = await BusinessSetting.getSettings();
  const quote = await buildQuote({
    items: body.items,
    couponCode: body.couponCode,
    customerId: body.customerId,
    manualDiscountPercent: body.manualDiscountPercent,
    maxManualPercent: maxManualFor(user, settings),
    channel: 'POS',
    settings,
  });
  return presentQuote(quote);
}

/**
 * Generate Bill: validates everything, recalculates on the server and writes
 * sale + payment + invoice + stock movements in ONE transaction.
 */
async function createPosSale(user, body, idempotencyKey) {
  const key = idempotencyKey ? `pos:${user._id}:${String(idempotencyKey).slice(0, 80)}` : undefined;
  if (key) {
    const existing = await Sale.findOne({ idempotencyKey: key });
    if (existing) return { sale: existing, duplicate: true };
  }

  const settings = await BusinessSetting.getSettings();
  const method = body.payment && body.payment.method;
  if (!settings.paymentMethods.pos.includes(method)) throw new ApiError(400, `${method} payments are not enabled for counter billing`);

  const counter = await resolveCounter(user, body.counterId);
  const customer = await resolveCustomer(body.customerId);
  const quote = await buildQuote({
    items: body.items,
    couponCode: body.couponCode,
    customerId: customer._id,
    manualDiscountPercent: body.manualDiscountPercent,
    maxManualPercent: maxManualFor(user, settings),
    channel: 'POS',
    settings,
  });

  const saleId = new mongoose.Types.ObjectId();
  const invoiceNumber = await nextNumber('invoice', settings.invoicePrefix);
  const paymentReference = await nextNumber('payment', 'PAY');
  const transactionReference = (body.payment.transactionReference || '').trim() || undefined;
  const now = new Date();

  try {
    const sale = await withTx(async (ctx) => {
      if (quote.offer) await offerService.consumeOffer(quote.offer._id, ctx);

      await inventoryService.deductStock(
        quote.needs,
        { referenceType: 'SALE', referenceId: saleId, userId: user._id, reason: `POS sale ${invoiceNumber}` },
        ctx
      );

      const payment = new Payment({
        paymentReference,
        kind: 'PAYMENT',
        sale: saleId,
        customer: customer._id,
        amount: quote.totals.grandTotal,
        method,
        status: 'SUCCESS',
        transactionId: transactionReference,
        paidAt: now,
        createdBy: user._id,
      });
      await payment.save({ session: ctx.session });
      ctx.track(Payment, payment._id);

      const saleDoc = new Sale({
        _id: saleId,
        invoiceNumber,
        saleType: 'COUNTER',
        customer: customer._id,
        customerSnapshot: customerSnapshot(customer),
        itemsSnapshot: quote.rows.map(toLineSnapshot),
        subtotal: quote.totals.subtotal,
        discount: quote.totals.discount,
        tax: quote.totals.tax,
        deliveryCharge: 0,
        grandTotal: quote.totals.grandTotal,
        couponCode: quote.offer ? quote.offer.couponCode : undefined,
        offer: quote.offer ? quote.offer._id : undefined,
        manualDiscountPercent: quote.manualDiscountPercent,
        payment: { method, status: 'SUCCESS', amountPaid: quote.totals.grandTotal, payment: payment._id, transactionReference, paidAt: now },
        seller: user._id,
        sellerSnapshot: { name: user.name, username: user.username },
        counter: counter._id,
        counterSnapshot: { counterName: counter.counterName, counterCode: counter.counterCode, location: counter.location },
        status: 'COMPLETED',
        idempotencyKey: key,
      });
      await saleDoc.save({ session: ctx.session });
      ctx.track(Sale, saleDoc._id);

      const invoice = invoiceService.buildInvoice(saleDoc, settings);
      await invoice.save({ session: ctx.session });
      ctx.track(Invoice, invoice._id);

      return saleDoc;
    });

    inventoryService.checkLowStock(quote.needs.map((n) => n.item._id));
    return { sale, duplicate: false };
  } catch (err) {
    if (key && err && err.code === 11000 && String(err.message).includes('idempotencyKey')) {
      const existing = await Sale.findOne({ idempotencyKey: key });
      if (existing) return { sale: existing, duplicate: true };
    }
    throw err;
  }
}

module.exports = { buildQuote, presentQuote, previewPos, createPosSale, customerSnapshot, toLineSnapshot, maxManualFor };
