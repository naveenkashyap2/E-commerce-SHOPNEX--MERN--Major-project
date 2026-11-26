const Return = require('../models/Return');
const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { parsePagination, escapeRegex } = require('../utils/helpers');
const returnService = require('../services/returnService');

async function scopeFor(user) {
  if (user.role !== 'CUSTOMER') return {};
  const c = await Customer.findOne({ user: user._id });
  return { customer: c ? c._id : null };
}

// POST /api/returns  (admin, or a customer for their delivered online order)
exports.createReturn = asyncHandler(async (req, res) => {
  const { ret, duplicate } = await returnService.createReturn(req.user, req.body, req.get('Idempotency-Key'));
  return created(res, { return: ret, duplicate }, duplicate ? 'This return was already requested' : 'Return requested successfully');
});

exports.listReturns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = await scopeFor(req.user);
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ returnNumber: rx }, { invoiceNumber: rx }, { customerName: rx }];
  }
  const [items, total] = await Promise.all([
    Return.find(filter).populate('requestedBy', 'name').populate('approvedBy', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Return.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

exports.getReturn = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, ...(await scopeFor(req.user)) };
  const ret = await Return.findOne(filter).populate('requestedBy', 'name').populate('approvedBy', 'name').populate('refundPayment', 'paymentReference status amount');
  if (!ret) throw new ApiError(404, 'Return not found');
  return ok(res, { return: ret });
});

// GET /api/returns/lookup?invoice=INV-000001  (admin: find the original sale and what can still be returned)
exports.lookupSale = asyncHandler(async (req, res) => {
  const invoice = String(req.query.invoice || '').trim();
  if (!invoice) throw new ApiError(400, 'Enter an invoice number');
  const sale = await Sale.findOne({ invoiceNumber: new RegExp(`^${escapeRegex(invoice)}$`, 'i') });
  if (!sale) throw new ApiError(404, 'No sale found with this invoice number');
  const lines = sale.itemsSnapshot.map((l, i) => ({
    lineIndex: i,
    item: l.item,
    productName: l.productName,
    itemId: l.itemId,
    sku: l.sku,
    unitPrice: l.unitPrice,
    soldQuantity: l.quantity,
    returnedQuantity: l.returnedQuantity || 0,
    returnableQuantity: l.quantity - (l.returnedQuantity || 0),
    lineTotal: l.total,
  }));
  return ok(res, {
    sale: { _id: sale._id, invoiceNumber: sale.invoiceNumber, saleType: sale.saleType, status: sale.status, createdAt: sale.createdAt, grandTotal: sale.grandTotal, customerSnapshot: sale.customerSnapshot, payment: sale.payment },
    lines,
  });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const ret = await returnService.updateStatus(req.params.id, req.body.status, { user: req.user, restock: req.body.restock });
  return ok(res, { return: ret }, `Return ${ret.status.toLowerCase()}`);
});
