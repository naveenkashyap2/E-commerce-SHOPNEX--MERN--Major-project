const Sale = require('../models/Sale');
const Invoice = require('../models/Invoice');
const Counter = require('../models/Counter');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, isValidObjectId } = require('../utils/helpers');
const { parseRange } = require('../utils/date');
const { sendCsv } = require('../utils/csv');
const billing = require('../services/billingService');

function buildFilter(req) {
  const q = req.query;
  const filter = {};
  const and = [];
  if (req.user.role === 'SELLER') filter.seller = req.user._id; // sellers only ever see their own sales
  else {
    if (q.seller && isValidObjectId(q.seller)) filter.seller = q.seller;
    if (q.counter && isValidObjectId(q.counter)) filter.counter = q.counter;
  }
  if (['ONLINE', 'COUNTER'].includes(q.saleType)) filter.saleType = q.saleType;
  if (q.paymentStatus) filter['payment.status'] = q.paymentStatus;
  if (q.paymentMethod) filter['payment.method'] = q.paymentMethod;
  if (q.status) filter.status = q.status;
  if (q.from || q.to) {
    const { from, to } = parseRange(q, { defaultDays: 3650 });
    filter.createdAt = { $gte: from, $lte: to };
  }
  if (q.q) {
    const rx = new RegExp(escapeRegex(String(q.q).trim()), 'i');
    and.push({ $or: [{ invoiceNumber: rx }, { 'customerSnapshot.name': rx }, { 'customerSnapshot.mobile': rx }, { orderNumber: rx }] });
  }
  return and.length ? { ...filter, $and: and } : filter;
}

const listSelect = '-itemsSnapshot.returnedQuantity';

// POST /api/sales/pos/preview - server-side price/discount/tax calculation for the POS screen
exports.previewPos = asyncHandler(async (req, res) => ok(res, await billing.previewPos(req.user, req.body)));

// POST /api/sales/pos  (Idempotency-Key header protects against double clicks / retries)
exports.createPosSale = asyncHandler(async (req, res) => {
  const { sale, duplicate } = await billing.createPosSale(req.user, req.body, req.get('Idempotency-Key'));
  const invoice = await Invoice.findOne({ sale: sale._id });
  return created(res, { sale, invoice: invoice && invoice._id, duplicate }, duplicate ? 'This bill was already generated' : 'Bill generated successfully');
});

exports.listSales = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const filter = buildFilter(req);
  const [rows, total, totals] = await Promise.all([
    Sale.find(filter).select(listSelect).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Sale.countDocuments(filter),
    Sale.aggregate([
      { $match: { ...filter, status: { $ne: 'CANCELLED' } } },
      { $group: { _id: null, amount: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
    ]),
  ]);
  return paginated(res, rows, { page, limit, total }, { summary: { amount: totals[0] ? totals[0].amount : 0, count: totals[0] ? totals[0].count : 0 } });
});

exports.getSale = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === 'SELLER') filter.seller = req.user._id;
  const sale = await Sale.findOne(filter);
  if (!sale) throw new ApiError(404, 'Sale not found');
  const invoice = await Invoice.findOne({ sale: sale._id }).select('_id invoiceNumber');
  return ok(res, { sale, invoice });
});

exports.exportSales = asyncHandler(async (req, res) => {
  const rows = await Sale.find(buildFilter(req)).sort({ createdAt: -1 }).limit(20000).lean();
  sendCsv(
    res,
    'sales.csv',
    [
      { label: 'Invoice No', key: 'invoiceNumber' },
      { label: 'Date', key: 'createdAt', type: 'date' },
      { label: 'Sale Type', key: 'saleType' },
      { label: 'Customer', value: (r) => r.customerSnapshot && r.customerSnapshot.name },
      { label: 'Mobile', value: (r) => r.customerSnapshot && r.customerSnapshot.mobile },
      { label: 'Counter', value: (r) => r.counterSnapshot && r.counterSnapshot.counterName },
      { label: 'Seller', value: (r) => r.sellerSnapshot && r.sellerSnapshot.name },
      { label: 'Subtotal', key: 'subtotal', type: 'money' },
      { label: 'Discount', key: 'discount', type: 'money' },
      { label: 'Tax', key: 'tax', type: 'money' },
      { label: 'Delivery', key: 'deliveryCharge', type: 'money' },
      { label: 'Grand Total', key: 'grandTotal', type: 'money' },
      { label: 'Payment Method', value: (r) => r.payment && r.payment.method },
      { label: 'Payment Status', value: (r) => r.payment && r.payment.status },
      { label: 'Status', key: 'status' },
    ],
    rows
  );
});

exports.counterOptions = asyncHandler(async (req, res) => {
  const counters = await Counter.find({ status: 'ACTIVE' }).select('counterName counterCode').sort({ counterCode: 1 });
  return ok(res, { items: counters });
});
