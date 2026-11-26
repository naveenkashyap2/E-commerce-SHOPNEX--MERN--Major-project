const Offer = require('../models/Offer');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, pick, toArray } = require('../utils/helpers');
const billing = require('../services/billingService');
const BusinessSetting = require('../models/BusinessSetting');

const FIELDS = [
  'name', 'couponCode', 'description', 'discountType', 'discountValue', 'minimumOrderAmount', 'maximumDiscount',
  'startDate', 'endDate', 'usageLimit', 'perCustomerLimit',
];

function buildData(body) {
  const data = pick(body, FIELDS);
  ['discountValue', 'minimumOrderAmount', 'maximumDiscount', 'usageLimit', 'perCustomerLimit'].forEach((k) => {
    if (data[k] !== undefined && data[k] !== '') data[k] = Number(data[k]);
    else delete data[k];
  });
  if (body.applicableCategories !== undefined) data.applicableCategories = toArray(body.applicableCategories);
  if (body.applicableItems !== undefined) data.applicableItems = toArray(body.applicableItems);
  return data;
}

exports.createOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.create(buildData(req.body));
  return created(res, { offer }, 'Offer created successfully');
});

exports.listOffers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { couponCode: rx }];
  }
  const [items, total] = await Promise.all([
    Offer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Offer.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

// Public: coupons currently running (for the storefront "Special offers" section)
exports.publicOffers = asyncHandler(async (req, res) => {
  const now = new Date();
  const items = await Offer.find({
    status: 'ACTIVE',
    startDate: { $lte: now },
    endDate: { $gte: now },
    $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
  })
    .select('name couponCode description discountType discountValue minimumOrderAmount maximumDiscount endDate')
    .sort({ endDate: 1 })
    .limit(10);
  return ok(res, { items });
});

exports.updateOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) throw new ApiError(404, 'Offer not found');
  Object.assign(offer, buildData(req.body));
  await offer.save();
  return ok(res, { offer }, 'Offer updated successfully');
});

exports.setOfferStatus = asyncHandler(async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) throw new ApiError(404, 'Offer not found');
  offer.status = req.body.status;
  await offer.save();
  return ok(res, { offer }, `Offer ${offer.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});

// POST /api/offers/validate  { couponCode, items[], customerId? } - the discount is always computed on the server
exports.validateOffer = asyncHandler(async (req, res) => {
  const settings = await BusinessSetting.getSettings();
  let customerId;
  if (req.user.role === 'CUSTOMER') {
    const c = await Customer.findOne({ user: req.user._id });
    customerId = c ? c._id : undefined;
  } else customerId = req.body.customerId;

  const channel = req.user.role === 'CUSTOMER' ? 'ONLINE' : 'POS';
  if (!req.body.couponCode) throw new ApiError(400, 'Enter a coupon code');
  const q = await billing.buildQuote({
    items: req.body.items,
    couponCode: req.body.couponCode,
    customerId,
    manualDiscountPercent: 0,
    maxManualPercent: 0,
    channel,
    settings,
  });
  return ok(res, billing.presentQuote(q), 'Coupon applied');
});
