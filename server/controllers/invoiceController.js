const Invoice = require('../models/Invoice');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, paginated } = require('../utils/response');
const { escapeRegex, parsePagination } = require('../utils/helpers');
const invoiceService = require('../services/invoiceService');

/** Loads a sale the current user is allowed to see (admin: all, seller: own, customer: own purchases). */
async function loadAuthorizedSale(user, saleId) {
  const sale = await Sale.findById(saleId);
  if (!sale) throw new ApiError(404, 'Invoice not found');
  if (user.role === 'SELLER' && String(sale.seller) !== String(user._id)) throw new ApiError(404, 'Invoice not found');
  if (user.role === 'CUSTOMER') {
    const c = await Customer.findOne({ user: user._id });
    if (!c || String(sale.customer) !== String(c._id)) throw new ApiError(404, 'Invoice not found');
  }
  return sale;
}

async function respond(req, res, sale) {
  const invoice = await Invoice.findOne({ sale: sale._id });
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  const view = invoiceService.presentInvoice(invoice, sale);
  if (req.query.format === 'pdf') {
    const pdf = await invoiceService.renderPdf(view);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${view.invoiceNumber}.pdf"`
    );
    return res.send(pdf);
  }
  return ok(res, { invoice: view });
}

// GET /api/sales/:id/invoice
exports.saleInvoice = asyncHandler(async (req, res) => respond(req, res, await loadAuthorizedSale(req.user, req.params.id)));

// GET /api/orders/:id/invoice
exports.orderInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select('sale');
  if (!order || !order.sale) throw new ApiError(404, 'Invoice not found');
  return respond(req, res, await loadAuthorizedSale(req.user, order.sale));
});

// GET /api/invoices?q=  (admin: search by invoice number / customer)
exports.listInvoices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ invoiceNumber: rx }, { 'customerSnapshot.name': rx }, { 'customerSnapshot.mobile': rx }];
  }
  const [items, total] = await Promise.all([
    Invoice.find(filter).select('invoiceNumber sale saleType customerSnapshot totalsSnapshot issuedAt').sort({ issuedAt: -1 }).skip(skip).limit(limit),
    Invoice.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});
