const mongoose = require('mongoose');
const Item = require('../models/Item');
const Category = require('../models/Category');
const StockHistory = require('../models/StockHistory');
const BusinessSetting = require('../models/BusinessSetting');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, isValidObjectId } = require('../utils/helpers');
const { parseRange } = require('../utils/date');
const { sendCsv } = require('../utils/csv');
const { withTx } = require('../utils/tx');
const inventory = require('../services/inventoryService');

exports.listInventory = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
  const and = [{ status: { $ne: 'ARCHIVED' } }];
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    and.push({ $or: [{ productName: rx }, { itemId: rx }, { sku: rx }] });
  }
  if (req.query.category && isValidObjectId(req.query.category)) and.push({ category: req.query.category });
  if (req.query.stock === 'low') and.push({ $expr: { $lte: ['$stock', '$minimumStock'] } });
  if (req.query.stock === 'out') and.push({ stock: 0 });
  const filter = { $and: and };

  const [rows, total, valuation] = await Promise.all([
    Item.find(filter).populate('category', 'categoryName categoryCode').sort({ productName: 1 }).skip(skip).limit(limit),
    Item.countDocuments(filter),
    Item.aggregate([
      { $match: filter },
      { $group: { _id: null, units: { $sum: '$stock' }, value: { $sum: { $multiply: ['$stock', '$purchasePrice'] } } } },
    ]),
  ]);
  const byCategory =
    req.query.groupBy === 'category'
      ? await Item.aggregate([
          { $match: { status: { $ne: 'ARCHIVED' } } },
          { $group: { _id: '$category', products: { $sum: 1 }, units: { $sum: '$stock' }, value: { $sum: { $multiply: ['$stock', '$purchasePrice'] } } } },
          { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'cat' } },
          { $unwind: '$cat' },
          { $project: { categoryName: '$cat.categoryName', categoryCode: '$cat.categoryCode', products: 1, units: 1, value: 1 } },
          { $sort: { categoryCode: 1 } },
        ])
      : undefined;

  return paginated(res, rows, { page, limit, total }, {
    summary: { totalUnits: valuation[0] ? valuation[0].units : 0, stockValue: valuation[0] ? valuation[0].value : 0 },
    ...(byCategory ? { byCategory } : {}),
  });
});

exports.getItemInventory = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId).populate('category', 'categoryName categoryCode');
  if (!item) throw new ApiError(404, 'Product not found');
  const history = await StockHistory.find({ item: item._id }).populate('createdBy', 'name').sort({ createdAt: -1 }).limit(20);
  return ok(res, { item, history });
});

exports.stockIn = asyncHandler(async (req, res) => {
  const { itemId, quantity, reason } = req.body;
  const item = await withTx((ctx) =>
    inventory.addStock(
      itemId,
      quantity,
      { movementType: 'PURCHASE_IN', referenceType: 'MANUAL', reason: reason || 'Stock purchase', userId: req.user._id },
      ctx
    )
  );
  return created(res, { item }, 'Stock added successfully');
});

exports.adjustment = asyncHandler(async (req, res) => {
  const { itemId, type, quantity, reason } = req.body;
  const item = await withTx((ctx) =>
    type === 'IN'
      ? inventory.addStock(itemId, quantity, { movementType: 'ADJUSTMENT_IN', referenceType: 'MANUAL', reason, userId: req.user._id }, ctx)
      : inventory.removeStock(itemId, quantity, { movementType: 'ADJUSTMENT_OUT', referenceType: 'MANUAL', reason, userId: req.user._id }, ctx)
  );
  if (type === 'OUT') inventory.checkLowStock([item._id]);
  return created(res, { item }, 'Stock adjusted successfully');
});

function historyFilter(query) {
  const filter = {};
  if (query.itemId && isValidObjectId(query.itemId)) filter.item = new mongoose.Types.ObjectId(query.itemId);
  if (query.type) filter.movementType = query.type;
  if (query.from || query.to) {
    const { from, to } = parseRange(query, { defaultDays: 3650 });
    filter.createdAt = { $gte: from, $lte: to };
  }
  return filter;
}

exports.history = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = historyFilter(req.query);
  const [rows, total] = await Promise.all([
    StockHistory.find(filter)
      .populate('item', 'productName itemId sku')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockHistory.countDocuments(filter),
  ]);
  return paginated(res, rows, { page, limit, total });
});

exports.lowStock = asyncHandler(async (req, res) => {
  const settings = await BusinessSetting.getSettings();
  const threshold = settings.lowStockThreshold;
  const filter = {
    status: 'ACTIVE',
    $or: [{ $expr: { $lte: ['$stock', '$minimumStock'] } }, { stock: { $lte: threshold } }],
  };
  const items = await Item.find(filter).populate('category', 'categoryName').sort({ stock: 1 }).limit(Number(req.query.limit) || 100);
  return ok(res, { items, threshold });
});

exports.exportStock = asyncHandler(async (req, res) => {
  const items = await Item.find({ status: { $ne: 'ARCHIVED' } }).populate('category', 'categoryName').sort({ itemId: 1 }).lean();
  sendCsv(
    res,
    'inventory.csv',
    [
      { label: 'Item ID', key: 'itemId' },
      { label: 'Product', key: 'productName' },
      { label: 'SKU', key: 'sku' },
      { label: 'Category', value: (r) => r.category && r.category.categoryName },
      { label: 'Stock', key: 'stock', type: 'number' },
      { label: 'Minimum Stock', key: 'minimumStock', type: 'number' },
      { label: 'Purchase Price', key: 'purchasePrice', type: 'money' },
      { label: 'Stock Value', value: (r) => r.stock * r.purchasePrice, type: 'money' },
    ],
    items
  );
});

module.exports.Category = Category;
