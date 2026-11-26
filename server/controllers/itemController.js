const Item = require('../models/Item');
const Category = require('../models/Category');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const StockHistory = require('../models/StockHistory');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, toArray, isValidObjectId } = require('../utils/helpers');
const { pct } = require('../utils/money');
const { uploadImages } = require('../config/cloudinary');

const isAdmin = (req) => req.user && req.user.role === 'ADMIN';

const present = (it, admin) => {
  const o = it.toObject ? it.toObject() : { ...it };
  if (!admin) delete o.purchasePrice;
  o.discountedPrice = o.sellingPrice - pct(o.sellingPrice, o.discount || 0);
  return o;
};

function normalizeBody(b, { creating }) {
  const out = {};
  ['productName', 'brand', 'description'].forEach((k) => {
    if (b[k] !== undefined) out[k] = b[k];
  });
  if (b.itemId !== undefined) out.itemId = String(b.itemId).trim().toUpperCase();
  if (b.sku !== undefined) out.sku = String(b.sku).trim().toUpperCase();
  if (b.category !== undefined) out.category = b.category;
  ['purchasePrice', 'sellingPrice', 'discount', 'taxRate', 'minimumStock'].forEach((k) => {
    if (b[k] !== undefined && b[k] !== '') out[k] = Number(b[k]);
  });
  if (creating && b.stock !== undefined && b.stock !== '') out.stock = Number(b.stock);
  if (b.sizes !== undefined) out.sizes = toArray(b.sizes);
  if (b.colors !== undefined) out.colors = toArray(b.colors);
  return out;
}

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { sellingPrice: 1 },
  price_desc: { sellingPrice: -1 },
  name: { productName: 1 },
  stock_asc: { stock: 1 },
  stock_desc: { stock: -1 },
};

exports.createItem = asyncHandler(async (req, res) => {
  const data = normalizeBody(req.body, { creating: true });
  const category = await Category.findById(data.category);
  if (!category) throw new ApiError(400, 'Selected category does not exist');
  data.images = req.files && req.files.length ? (await uploadImages(req.files, 'items')).map((i) => i.url) : [];

  const item = await Item.create(data);
  if (item.stock > 0) {
    await StockHistory.create({
      item: item._id,
      movementType: 'PURCHASE_IN',
      quantity: item.stock,
      previousStock: 0,
      newStock: item.stock,
      referenceType: 'MANUAL',
      reason: 'Opening stock',
      createdBy: req.user._id,
    });
  }
  await item.populate('category', 'categoryName categoryCode');
  return created(res, { item: present(item, true) }, 'Product created successfully');
});

exports.listItems = asyncHandler(async (req, res) => {
  const admin = isAdmin(req);
  const q = req.query;
  const { page, limit, skip } = parsePagination(q, { defaultLimit: 12, maxLimit: 100 });
  const and = [];

  if (!admin) {
    and.push({ status: 'ACTIVE' });
    const activeCats = await Category.find({ status: 'ACTIVE' }).distinct('_id');
    and.push({ category: { $in: activeCats } });
  } else if (q.status && q.status !== 'ALL') and.push({ status: q.status });
  else if (!q.status) and.push({ status: { $ne: 'ARCHIVED' } });

  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    and.push({ $or: [{ productName: rx }, { itemId: rx }, { sku: rx }, { brand: rx }] });
  }
  if (q.category && isValidObjectId(q.category)) and.push({ category: q.category });
  if (q.categoryCode) {
    const cat = await Category.findOne({ categoryCode: String(q.categoryCode).toUpperCase() });
    and.push({ category: cat ? cat._id : null });
  }
  if (q.brand) and.push({ brand: { $in: toArray(q.brand) } });
  if (q.size) and.push({ sizes: { $in: toArray(q.size) } });
  if (q.color) and.push({ colors: { $in: toArray(q.color) } });
  const price = {};
  if (q.minPrice !== undefined && q.minPrice !== '' && !Number.isNaN(Number(q.minPrice))) price.$gte = Number(q.minPrice);
  if (q.maxPrice !== undefined && q.maxPrice !== '' && !Number.isNaN(Number(q.maxPrice))) price.$lte = Number(q.maxPrice);
  if (Object.keys(price).length) and.push({ sellingPrice: price });
  if (q.stock === 'in') and.push({ stock: { $gt: 0 } });
  if (q.stock === 'out') and.push({ stock: 0 });
  if (q.stock === 'low') and.push({ $expr: { $lte: ['$stock', '$minimumStock'] } });

  const filter = and.length ? { $and: and } : {};
  let query = Item.find(filter)
    .populate('category', 'categoryName categoryCode')
    .sort(SORTS[q.sort] || SORTS.newest)
    .skip(skip)
    .limit(limit);
  if (!admin) query = query.select('-purchasePrice');
  const [rows, total] = await Promise.all([query, Item.countDocuments(filter)]);
  return paginated(res, rows.map((r) => present(r, admin)), { page, limit, total });
});

exports.getItem = asyncHandler(async (req, res) => {
  const admin = isAdmin(req);
  const item = await Item.findById(req.params.id).populate('category', 'categoryName categoryCode status');
  if (!item || (!admin && (item.status !== 'ACTIVE' || !item.category || item.category.status !== 'ACTIVE'))) {
    throw new ApiError(404, 'Product not found');
  }
  return ok(res, { item: present(item, admin) });
});

exports.facets = asyncHandler(async (req, res) => {
  const activeCats = await Category.find({ status: 'ACTIVE' }).distinct('_id');
  const base = { status: 'ACTIVE', category: { $in: activeCats } };
  const [brands, sizes, colors, price] = await Promise.all([
    Item.distinct('brand', base),
    Item.distinct('sizes', base),
    Item.distinct('colors', base),
    Item.aggregate([{ $match: base }, { $group: { _id: null, min: { $min: '$sellingPrice' }, max: { $max: '$sellingPrice' } } }]),
  ]);
  return ok(res, {
    brands: brands.filter(Boolean).sort(),
    sizes: sizes.filter(Boolean),
    colors: colors.filter(Boolean).sort(),
    price: price[0] ? { min: price[0].min, max: price[0].max } : { min: 0, max: 0 },
  });
});

exports.trending = asyncHandler(async (req, res) => {
  const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const since = new Date(Date.now() - 90 * 86400000);
  const top = await Sale.aggregate([
    { $match: { status: { $ne: 'CANCELLED' }, createdAt: { $gte: since } } },
    { $unwind: '$itemsSnapshot' },
    { $group: { _id: '$itemsSnapshot.item', qty: { $sum: '$itemsSnapshot.quantity' } } },
    { $sort: { qty: -1 } },
    { $limit: limit * 2 },
  ]);
  const activeCats = await Category.find({ status: 'ACTIVE' }).distinct('_id');
  const base = { status: 'ACTIVE', stock: { $gt: 0 }, category: { $in: activeCats } };
  const found = await Item.find({ ...base, _id: { $in: top.map((t) => t._id) } }).select('-purchasePrice').populate('category', 'categoryName categoryCode');
  const rank = new Map(top.map((t, i) => [String(t._id), i]));
  let items = found.sort((a, b) => rank.get(String(a._id)) - rank.get(String(b._id))).slice(0, limit);
  if (items.length < limit) {
    const extra = await Item.find({ ...base, _id: { $nin: items.map((i) => i._id) } })
      .select('-purchasePrice')
      .populate('category', 'categoryName categoryCode')
      .sort({ createdAt: -1 })
      .limit(limit - items.length);
    items = items.concat(extra);
  }
  return ok(res, { items: items.map((i) => present(i, false)) });
});

exports.updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Product not found');
  const data = normalizeBody(req.body, { creating: false }); // stock is changed only via Inventory
  if (data.category && String(data.category) !== String(item.category)) {
    if (!(await Category.exists({ _id: data.category }))) throw new ApiError(400, 'Selected category does not exist');
  }
  Object.assign(item, data);

  let keep = item.images;
  if (req.body.existingImages !== undefined) {
    const wanted = toArray(req.body.existingImages);
    keep = item.images.filter((url) => wanted.includes(url));
  }
  const added = req.files && req.files.length ? (await uploadImages(req.files, 'items')).map((i) => i.url) : [];
  item.images = [...keep, ...added].slice(0, 6);

  await item.save();
  await item.populate('category', 'categoryName categoryCode');
  return ok(res, { item: present(item, true) }, 'Product updated successfully');
});

exports.setItemStatus = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Product not found');
  item.status = req.body.status;
  await item.save();
  return ok(res, { item: present(item, true) }, `Product ${item.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});

// Products referenced by history are archived, never destroyed.
exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Product not found');
  const [inSales, inOrders, moved] = await Promise.all([
    Sale.exists({ 'itemsSnapshot.item': item._id }),
    Order.exists({ 'itemsSnapshot.item': item._id }),
    StockHistory.countDocuments({ item: item._id, referenceType: { $ne: 'MANUAL' } }),
  ]);
  if (inSales || inOrders || moved > 0) {
    item.status = 'ARCHIVED';
    await item.save();
    return ok(res, { item: present(item, true), archived: true }, 'This product has sales history, so it was archived instead of deleted');
  }
  await StockHistory.deleteMany({ item: item._id });
  await item.deleteOne();
  return ok(res, { archived: false }, 'Product deleted successfully');
});
