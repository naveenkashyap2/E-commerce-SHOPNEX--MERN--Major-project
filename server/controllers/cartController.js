const Cart = require('../models/Cart');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

const populate = (q) => q.populate({ path: 'items.item', select: 'productName itemId sku sellingPrice discount stock status images sizes colors' });

const view = (cart) => ({
  items: (cart ? cart.items : [])
    .filter((l) => l.item)
    .map((l) => ({ itemId: String(l.item._id), quantity: l.quantity, size: l.size, color: l.color, product: l.item })),
});

// GET /api/cart - the saved cart of the logged-in customer
exports.getCart = asyncHandler(async (req, res) => {
  const cart = await populate(Cart.findOne({ user: req.user._id }));
  return ok(res, view(cart));
});

// PUT /api/cart - replaces the saved cart (prices are never stored; they are re-read at checkout)
exports.saveCart = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body.items) ? req.body.items.slice(0, 100) : [];
  const ids = incoming.map((l) => String(l.itemId)).filter((id) => /^[a-f\d]{24}$/i.test(id));
  const valid = new Set((await Item.find({ _id: { $in: ids }, status: 'ACTIVE' }).select('_id')).map((i) => String(i._id)));
  const items = incoming
    .filter((l) => valid.has(String(l.itemId)) && Number.isInteger(Number(l.quantity)) && Number(l.quantity) >= 1)
    .map((l) => ({ item: l.itemId, quantity: Math.min(999, Number(l.quantity)), size: l.size || undefined, color: l.color || undefined }));
  const cart = await populate(Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items } }, { upsert: true, new: true, setDefaultsOnInsert: true }));
  return ok(res, view(cart), 'Cart saved');
});
