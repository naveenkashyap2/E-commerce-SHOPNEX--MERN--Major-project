const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, pick, normalizeMobile } = require('../utils/helpers');
const { createCustomer, CUSTOMER_FIELDS } = require('../services/customerService');

const statsFor = async (ids) => {
  const rows = await Sale.aggregate([
    { $match: { customer: { $in: ids }, status: { $ne: 'CANCELLED' } } },
    { $group: { _id: '$customer', orders: { $sum: 1 }, spent: { $sum: '$grandTotal' }, last: { $max: '$createdAt' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
};

exports.createCustomer = asyncHandler(async (req, res) => {
  try {
    const customer = await createCustomer(pick(req.body, CUSTOMER_FIELDS), { customerType: 'WALK_IN' });
    return created(res, { customer }, 'Customer created successfully');
  } catch (err) {
    // helps the POS screen select the existing record instead of creating a duplicate
    if (err.existing) {
      return res.status(409).json({ success: false, message: err.message, errors: err.errors, data: { existing: err.existing } });
    }
    throw err;
  }
});

exports.listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.customerType = req.query.type;
  if (req.query.q) {
    const raw = String(req.query.q).trim();
    const rx = new RegExp(escapeRegex(raw), 'i');
    const digits = normalizeMobile(raw);
    const or = [{ name: rx }, { customerCode: rx }];
    if (digits) or.push({ mobile: new RegExp(escapeRegex(digits)) });
    filter.$or = or;
  }
  const [rows, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Customer.countDocuments(filter),
  ]);
  const stats = await statsFor(rows.map((c) => c._id));
  const items = rows.map((c) => {
    const s = stats.get(String(c._id)) || {};
    return { ...c, totalOrders: s.orders || 0, totalSpending: s.spent || 0, lastPurchase: s.last };
  });
  return paginated(res, items, { page, limit, total });
});

exports.getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id).lean();
  if (!customer) throw new ApiError(404, 'Customer not found');
  const s = (await statsFor([customer._id])).get(String(customer._id)) || {};
  return ok(res, { customer: { ...customer, totalOrders: s.orders || 0, totalSpending: s.spent || 0, lastPurchase: s.last } });
});

exports.updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  const data = pick(req.body, CUSTOMER_FIELDS);

  if (data.mobile && data.mobile !== customer.mobile) {
    if (req.user.role !== 'ADMIN') throw new ApiError(403, 'Only an admin can change a customer mobile number');
    if (await Customer.exists({ mobile: data.mobile, _id: { $ne: customer._id } })) {
      throw new ApiError(409, 'A customer with this mobile number already exists');
    }
    if (customer.user && (await User.exists({ mobile: data.mobile, _id: { $ne: customer.user } }))) {
      throw new ApiError(409, 'This mobile number belongs to another account');
    }
  }
  Object.assign(customer, data);
  if (req.user.role === 'ADMIN' && req.body.status && ['ACTIVE', 'INACTIVE'].includes(req.body.status)) {
    customer.status = req.body.status;
    if (customer.user) await User.updateOne({ _id: customer.user }, { $set: { status: req.body.status } });
  }
  await customer.save();
  if (customer.user && (data.name || data.mobile || data.email)) {
    await User.updateOne({ _id: customer.user }, { $set: pick(data, ['name', 'mobile', 'email']) });
  }
  return ok(res, { customer }, 'Customer updated successfully');
});

exports.setCustomerStatus = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  customer.status = req.body.status;
  await customer.save();
  if (customer.user) await User.updateOne({ _id: customer.user }, { $set: { status: customer.status } });
  return ok(res, { customer }, `Customer ${customer.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});

exports.customerHistory = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id).lean();
  if (!customer) throw new ApiError(404, 'Customer not found');
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const filter = { customer: customer._id };
  const [sales, total, agg, orders] = await Promise.all([
    Sale.find(filter)
      .select('invoiceNumber saleType grandTotal payment.method payment.status status createdAt itemsSnapshot.productName itemsSnapshot.quantity orderNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Sale.countDocuments(filter),
    Sale.aggregate([
      { $match: { ...filter, status: { $ne: 'CANCELLED' } } },
      { $group: { _id: null, spent: { $sum: '$grandTotal' }, n: { $sum: 1 } } },
    ]),
    Order.countDocuments(filter),
  ]);
  return paginated(res, sales, { page, limit, total }, {
    customer,
    summary: { totalSpending: agg[0] ? agg[0].spent : 0, totalPurchases: agg[0] ? agg[0].n : 0, totalOnlineOrders: orders },
  });
});
