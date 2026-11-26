const Sale = require('../models/Sale');
const Order = require('../models/Order');
const Item = require('../models/Item');
const Category = require('../models/Category');
const Customer = require('../models/Customer');
const User = require('../models/User');
const Counter = require('../models/Counter');
const Return = require('../models/Return');
const Payment = require('../models/Payment');
const StockHistory = require('../models/StockHistory');
const BusinessSetting = require('../models/BusinessSetting');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { parseRange, periodFormat, startOfDay, endOfDay, TZ } = require('../utils/date');
const { sendCsv } = require('../utils/csv');

const PAID = ['SUCCESS', 'PARTIALLY_REFUNDED', 'REFUNDED'];

// Revenue definitions used by every report (returned with each response)
const DEFINITIONS = {
  grossSales: 'Sum of grand totals of all non-cancelled sales (paid or unpaid).',
  paidRevenue: 'Sum of grand totals of non-cancelled sales whose payment is collected (SUCCESS, PARTIALLY_REFUNDED or REFUNDED).',
  refunds: 'Sum of confirmed (SUCCESS) refund payments.',
  netRevenue: 'Paid revenue minus confirmed refunds.',
};

const saleMatch = (range, extra = {}) => ({
  status: { $ne: 'CANCELLED' },
  createdAt: { $gte: range.from, $lte: range.to },
  ...extra,
});

const dateGroup = (period) => ({ $dateToString: { format: periodFormat(period), date: '$createdAt', timezone: TZ } });

const paidExpr = { $cond: [{ $in: ['$payment.status', PAID] }, '$grandTotal', 0] };

const summaryGroup = {
  _id: null,
  orders: { $sum: 1 },
  grossSales: { $sum: '$grandTotal' },
  paidRevenue: { $sum: paidExpr },
  discount: { $sum: '$discount' },
  tax: { $sum: '$tax' },
  delivery: { $sum: '$deliveryCharge' },
};

async function refundTotal(range) {
  const r = await Payment.aggregate([
    { $match: { kind: 'REFUND', status: 'SUCCESS', paidAt: { $gte: range.from, $lte: range.to } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return r[0] ? r[0].total : 0;
}

async function summary(range, extra = {}) {
  const [s] = await Sale.aggregate([{ $match: saleMatch(range, extra) }, { $group: summaryGroup }]);
  const base = s || { orders: 0, grossSales: 0, paidRevenue: 0, discount: 0, tax: 0, delivery: 0 };
  const refunds = Object.keys(extra).length ? 0 : await refundTotal(range);
  return { ...base, _id: undefined, refunds, netRevenue: base.paidRevenue - refunds };
}

const send = (req, res, payload, csv) => {
  if (req.query.format === 'csv' && csv) return sendCsv(res, csv.filename, csv.columns, csv.rows);
  return ok(res, { ...payload, definitions: DEFINITIONS });
};

// ---------------------------------------------------------------- dashboard
exports.dashboard = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(req.query.period) ? req.query.period : 'daily';
  const today = { from: startOfDay(), to: endOfDay() };
  const settings = await BusinessSetting.getSettings();
  const yearAgo = new Date(Date.now() - 366 * 86400000);
  const allTime = { from: new Date(0), to: new Date(8.64e15) };

  const [
    allSales, todaySales, totalProducts, totalCategories, totalCustomers, totalSellers, totalOrders, pendingOrders,
    totalCounters, lowStockCount, totalReturns, refunds,
    salesSeries, monthly, yearly, byType, topProducts, byCategory, byPayment,
    recentOrders, recentPos, lowStockItems,
  ] = await Promise.all([
    Sale.aggregate([{ $match: { status: { $ne: 'CANCELLED' } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$grandTotal' }, paid: { $sum: paidExpr } } }]),
    Sale.aggregate([{ $match: saleMatch(today) }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$grandTotal' } } }]),
    Item.countDocuments({ status: { $ne: 'ARCHIVED' } }),
    Category.countDocuments({}),
    Customer.countDocuments({}),
    User.countDocuments({ role: 'SELLER' }),
    Order.countDocuments({}),
    Order.countDocuments({ orderStatus: 'PENDING' }),
    Counter.countDocuments({}),
    Item.countDocuments({ status: 'ACTIVE', $or: [{ $expr: { $lte: ['$stock', '$minimumStock'] } }, { stock: { $lte: settings.lowStockThreshold } }] }),
    Return.countDocuments({}),
    refundTotal(allTime),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $group: { _id: dateGroup(period), sales: { $sum: 1 }, amount: { $sum: '$grandTotal' } } },
      { $sort: { _id: 1 } },
    ]),
    Sale.aggregate([
      { $match: { status: { $ne: 'CANCELLED' }, createdAt: { $gte: yearAgo } } },
      { $group: { _id: dateGroup('monthly'), revenue: { $sum: paidExpr }, gross: { $sum: '$grandTotal' } } },
      { $sort: { _id: 1 } },
    ]),
    Sale.aggregate([
      { $match: { status: { $ne: 'CANCELLED' } } },
      { $group: { _id: dateGroup('yearly'), revenue: { $sum: paidExpr }, gross: { $sum: '$grandTotal' } } },
      { $sort: { _id: 1 } },
    ]),
    Sale.aggregate([{ $match: saleMatch(range) }, { $group: { _id: '$saleType', sales: { $sum: 1 }, amount: { $sum: '$grandTotal' } } }]),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $unwind: '$itemsSnapshot' },
      { $group: { _id: '$itemsSnapshot.item', name: { $first: '$itemsSnapshot.productName' }, itemId: { $first: '$itemsSnapshot.itemId' }, quantity: { $sum: '$itemsSnapshot.quantity' }, revenue: { $sum: '$itemsSnapshot.total' } } },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $unwind: '$itemsSnapshot' },
      { $group: { _id: '$itemsSnapshot.categoryName', quantity: { $sum: '$itemsSnapshot.quantity' }, revenue: { $sum: '$itemsSnapshot.total' } } },
      { $sort: { revenue: -1 } },
    ]),
    Sale.aggregate([{ $match: saleMatch(range) }, { $group: { _id: '$payment.method', count: { $sum: 1 }, amount: { $sum: '$grandTotal' } } }, { $sort: { amount: -1 } }]),
    Order.find({}).select('orderNumber customerSnapshot.name grandTotal orderStatus payment.status createdAt').sort({ createdAt: -1 }).limit(5),
    Sale.find({ saleType: 'COUNTER' }).select('invoiceNumber customerSnapshot.name grandTotal counterSnapshot sellerSnapshot createdAt').sort({ createdAt: -1 }).limit(5),
    Item.find({ status: 'ACTIVE', $or: [{ $expr: { $lte: ['$stock', '$minimumStock'] } }, { stock: { $lte: settings.lowStockThreshold } }] })
      .select('productName itemId stock minimumStock')
      .sort({ stock: 1 })
      .limit(6),
  ]);

  const a = allSales[0] || { count: 0, amount: 0, paid: 0 };
  const t = todaySales[0] || { count: 0, amount: 0 };
  return ok(res, {
    range,
    period,
    cards: {
      totalSales: { count: a.count, amount: a.amount },
      todaySales: { count: t.count, amount: t.amount },
      totalRevenue: a.paid - refunds,
      totalProducts,
      totalCategories,
      totalCustomers,
      totalSellers,
      totalOrders,
      pendingOrders,
      totalCounters,
      lowStockProducts: lowStockCount,
      totalReturns,
    },
    charts: {
      sales: salesSeries.map((r) => ({ label: r._id, sales: r.sales, amount: r.amount })),
      monthlyRevenue: monthly.map((r) => ({ label: r._id, revenue: r.revenue, gross: r.gross })),
      yearlyRevenue: yearly.map((r) => ({ label: r._id, revenue: r.revenue, gross: r.gross })),
      onlineVsCounter: byType.map((r) => ({ type: r._id, sales: r.sales, amount: r.amount })),
      topProducts: topProducts.map((r) => ({ itemId: r.itemId, name: r.name, quantity: r.quantity, revenue: r.revenue })),
      categorySales: byCategory.map((r) => ({ category: r._id || 'Uncategorised', quantity: r.quantity, revenue: r.revenue })),
      paymentMethods: byPayment.map((r) => ({ method: r._id, count: r.count, amount: r.amount })),
    },
    recentOrders,
    recentPosSales: recentPos,
    lowStock: lowStockItems,
    definitions: DEFINITIONS,
  });
});

// ---------------------------------------------------------------- sales
exports.sales = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(req.query.period) ? req.query.period : 'daily';
  const extra = ['ONLINE', 'COUNTER'].includes(req.query.saleType) ? { saleType: req.query.saleType } : {};
  const [series, sum] = await Promise.all([
    Sale.aggregate([
      { $match: saleMatch(range, extra) },
      { $group: { _id: dateGroup(period), orders: { $sum: 1 }, grossSales: { $sum: '$grandTotal' }, paidRevenue: { $sum: paidExpr }, discount: { $sum: '$discount' }, tax: { $sum: '$tax' } } },
      { $sort: { _id: 1 } },
    ]),
    summary(range, extra),
  ]);
  const rows = series.map((r) => ({ period: r._id, ...r, _id: undefined }));
  return send(req, res, { range, period, summary: sum, series: rows }, {
    filename: `sales-${period}.csv`,
    columns: [
      { label: 'Period', key: 'period' }, { label: 'Orders', key: 'orders', type: 'number' },
      { label: 'Gross Sales', key: 'grossSales', type: 'money' }, { label: 'Paid Revenue', key: 'paidRevenue', type: 'money' },
      { label: 'Discount', key: 'discount', type: 'money' }, { label: 'Tax', key: 'tax', type: 'money' },
    ],
    rows,
  });
});

// ---------------------------------------------------------------- products
exports.products = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const sold = await Sale.aggregate([
    { $match: saleMatch(range) },
    { $unwind: '$itemsSnapshot' },
    { $group: { _id: '$itemsSnapshot.item', quantity: { $sum: '$itemsSnapshot.quantity' }, revenue: { $sum: '$itemsSnapshot.total' } } },
  ]);
  const soldMap = new Map(sold.map((s) => [String(s._id), s]));
  const items = await Item.find({ status: { $ne: 'ARCHIVED' } }).populate('category', 'categoryName').select('productName itemId sku category stock').lean();
  const all = items.map((it) => {
    const s = soldMap.get(String(it._id)) || { quantity: 0, revenue: 0 };
    return { itemId: it.itemId, productName: it.productName, sku: it.sku, category: it.category && it.category.categoryName, stock: it.stock, quantity: s.quantity, revenue: s.revenue };
  });
  const best = [...all].filter((r) => r.quantity > 0).sort((a, b) => b.quantity - a.quantity);
  const least = [...all].sort((a, b) => a.quantity - b.quantity || a.productName.localeCompare(b.productName)).slice(0, 10);
  const categories = await Sale.aggregate([
    { $match: saleMatch(range) },
    { $unwind: '$itemsSnapshot' },
    { $group: { _id: '$itemsSnapshot.categoryName', quantity: { $sum: '$itemsSnapshot.quantity' }, revenue: { $sum: '$itemsSnapshot.total' } } },
    { $sort: { revenue: -1 } },
  ]);
  return send(req, res, {
    range,
    bestSelling: best.slice(0, 10),
    leastSelling: least,
    productRevenue: [...all].sort((a, b) => b.revenue - a.revenue),
    categorySales: categories.map((c) => ({ category: c._id || 'Uncategorised', quantity: c.quantity, revenue: c.revenue })),
  }, {
    filename: 'product-revenue.csv',
    columns: [
      { label: 'Item ID', key: 'itemId' }, { label: 'Product', key: 'productName' }, { label: 'Category', key: 'category' },
      { label: 'Units Sold', key: 'quantity', type: 'number' }, { label: 'Revenue', key: 'revenue', type: 'money' }, { label: 'Stock', key: 'stock', type: 'number' },
    ],
    rows: [...all].sort((a, b) => b.revenue - a.revenue),
  });
});

// ---------------------------------------------------------------- customers
exports.customers = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const [total, fresh, spending, repeat] = await Promise.all([
    Customer.countDocuments({}),
    Customer.countDocuments({ createdAt: { $gte: range.from, $lte: range.to } }),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $group: { _id: '$customer', name: { $first: '$customerSnapshot.name' }, mobile: { $first: '$customerSnapshot.mobile' }, purchases: { $sum: 1 }, spent: { $sum: '$grandTotal' } } },
      { $sort: { spent: -1 } },
      { $limit: 100 },
    ]),
    Sale.aggregate([
      { $match: { status: { $ne: 'CANCELLED' } } },
      { $group: { _id: '$customer', purchases: { $sum: 1 } } },
      { $match: { purchases: { $gte: 2 } } },
      { $count: 'n' },
    ]),
  ]);
  const rows = spending.map((r) => ({ customer: r.name, mobile: r.mobile, purchases: r.purchases, spent: r.spent }));
  return send(req, res, {
    range,
    summary: { totalCustomers: total, newCustomers: fresh, repeatCustomers: repeat[0] ? repeat[0].n : 0 },
    spending: rows,
  }, {
    filename: 'customer-spending.csv',
    columns: [{ label: 'Customer', key: 'customer' }, { label: 'Mobile', key: 'mobile' }, { label: 'Purchases', key: 'purchases', type: 'number' }, { label: 'Spent', key: 'spent', type: 'money' }],
    rows,
  });
});

// ---------------------------------------------------------------- sellers / counters
async function groupedByStaff(range, field) {
  const idPath = field === 'seller' ? '$seller' : '$counter';
  const namePath = field === 'seller' ? '$sellerSnapshot.name' : '$counterSnapshot.counterName';
  const codePath = field === 'seller' ? '$sellerSnapshot.username' : '$counterSnapshot.counterCode';
  const rows = await Sale.aggregate([
    { $match: saleMatch(range, { saleType: 'COUNTER' }) },
    { $group: { _id: idPath, name: { $first: namePath }, code: { $first: codePath }, sales: { $sum: 1 }, grossSales: { $sum: '$grandTotal' }, revenue: { $sum: paidExpr }, discount: { $sum: '$discount' } } },
    { $sort: { revenue: -1 } },
  ]);
  const total = rows.reduce((a, r) => a + r.grossSales, 0);
  return rows.map((r) => ({
    id: r._id, name: r.name, code: r.code, sales: r.sales, grossSales: r.grossSales, revenue: r.revenue, discount: r.discount,
    averageBill: r.sales ? Math.round(r.grossSales / r.sales) : 0,
    share: total ? Math.round((r.grossSales / total) * 1000) / 10 : 0,
  }));
}

const staffCols = (nameLabel, codeLabel) => [
  { label: nameLabel, key: 'name' }, { label: codeLabel, key: 'code' }, { label: 'Sales', key: 'sales', type: 'number' },
  { label: 'Gross Sales', key: 'grossSales', type: 'money' }, { label: 'Paid Revenue', key: 'revenue', type: 'money' },
  { label: 'Discount', key: 'discount', type: 'money' }, { label: 'Average Bill', key: 'averageBill', type: 'money' },
];

exports.sellers = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const rows = await groupedByStaff(range, 'seller');
  return send(req, res, { range, sellers: rows }, { filename: 'seller-report.csv', columns: staffCols('Seller', 'Username'), rows });
});

exports.counters = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const rows = await groupedByStaff(range, 'counter');
  return send(req, res, { range, counters: rows }, { filename: 'counter-report.csv', columns: staffCols('Counter', 'Code'), rows });
});

// ---------------------------------------------------------------- inventory
exports.inventory = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const settings = await BusinessSetting.getSettings();
  const lowFilter = { status: 'ACTIVE', $or: [{ $expr: { $lte: ['$stock', '$minimumStock'] } }, { stock: { $lte: settings.lowStockThreshold } }] };
  const [items, low, movement, valuation] = await Promise.all([
    Item.find({ status: { $ne: 'ARCHIVED' } }).populate('category', 'categoryName').sort({ itemId: 1 }).lean(),
    Item.find(lowFilter).select('productName itemId stock minimumStock').sort({ stock: 1 }).lean(),
    StockHistory.aggregate([
      { $match: { createdAt: { $gte: range.from, $lte: range.to } } },
      { $group: { _id: '$movementType', movements: { $sum: 1 }, units: { $sum: '$quantity' } } },
      { $sort: { _id: 1 } },
    ]),
    Item.aggregate([
      { $match: { status: { $ne: 'ARCHIVED' } } },
      { $group: { _id: null, units: { $sum: '$stock' }, costValue: { $sum: { $multiply: ['$stock', '$purchasePrice'] } }, retailValue: { $sum: { $multiply: ['$stock', '$sellingPrice'] } } } },
    ]),
  ]);
  const rows = items.map((r) => ({
    itemId: r.itemId, productName: r.productName, sku: r.sku, category: r.category && r.category.categoryName,
    stock: r.stock, minimumStock: r.minimumStock, purchasePrice: r.purchasePrice, stockValue: r.stock * r.purchasePrice,
  }));
  const v = valuation[0] || { units: 0, costValue: 0, retailValue: 0 };
  return send(req, res, {
    range,
    valuation: { totalUnits: v.units, costValue: v.costValue, retailValue: v.retailValue },
    stock: rows,
    lowStock: low,
    movement: movement.map((m) => ({ type: m._id, movements: m.movements, units: m.units })),
  }, {
    filename: 'stock-valuation.csv',
    columns: [
      { label: 'Item ID', key: 'itemId' }, { label: 'Product', key: 'productName' }, { label: 'SKU', key: 'sku' }, { label: 'Category', key: 'category' },
      { label: 'Stock', key: 'stock', type: 'number' }, { label: 'Min Stock', key: 'minimumStock', type: 'number' },
      { label: 'Purchase Price', key: 'purchasePrice', type: 'money' }, { label: 'Stock Value', key: 'stockValue', type: 'money' },
    ],
    rows,
  });
});

// ---------------------------------------------------------------- payments / financial
exports.payments = asyncHandler(async (req, res) => {
  const range = parseRange(req.query, { defaultDays: 30 });
  const [sum, byMethod, byStatus] = await Promise.all([
    summary(range),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $group: { _id: '$payment.method', count: { $sum: 1 }, amount: { $sum: '$grandTotal' }, collected: { $sum: paidExpr } } },
      { $sort: { amount: -1 } },
    ]),
    Sale.aggregate([
      { $match: saleMatch(range) },
      { $group: { _id: '$payment.status', count: { $sum: 1 }, amount: { $sum: '$grandTotal' } } },
    ]),
  ]);
  const rows = byMethod.map((r) => ({ method: r._id, count: r.count, amount: r.amount, collected: r.collected }));
  return send(req, res, {
    range,
    financial: { totalRevenue: sum.paidRevenue, grossSales: sum.grossSales, totalDiscounts: sum.discount, totalTax: sum.tax, totalRefunds: sum.refunds, netRevenue: sum.netRevenue },
    byMethod: rows,
    byStatus: byStatus.map((r) => ({ status: r._id, count: r.count, amount: r.amount })),
  }, {
    filename: 'payment-methods.csv',
    columns: [{ label: 'Method', key: 'method' }, { label: 'Sales', key: 'count', type: 'number' }, { label: 'Amount', key: 'amount', type: 'money' }, { label: 'Collected', key: 'collected', type: 'money' }],
    rows,
  });
});
