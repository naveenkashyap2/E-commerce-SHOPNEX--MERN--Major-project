const BusinessSetting = require('../models/BusinessSetting');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, paginated } = require('../utils/response');
const { parsePagination, pick, toArray } = require('../utils/helpers');
const { uploadImage } = require('../config/cloudinary');
const config = require('../config/env');

const FIELDS = [
  'storeName', 'address', 'phone', 'email', 'gstin', 'currency', 'invoicePrefix', 'orderPrefix', 'returnPolicy',
];
const NUMBER_FIELDS = ['lowStockThreshold', 'deliveryCharge', 'freeDeliveryThreshold', 'returnWindowDays', 'maxSellerDiscountPercent'];
const BOOL_FIELDS = ['taxEnabled', 'allowCouponsOnPOS', 'requireSellerOnCounter'];
const POS_METHODS = ['CASH', 'UPI', 'CARD', 'OTHER'];
const ONLINE_METHODS = ['COD', 'UPI', 'RAZORPAY'];

const toBool = (v) => v === true || v === 'true';

// Public: store info for the storefront/footer/invoice header (no secrets)
exports.publicSettings = asyncHandler(async (req, res) => {
  const s = await BusinessSetting.getSettings();
  const online = s.paymentMethods.online.filter((m) => m !== 'RAZORPAY' || config.razorpay.enabled);
  return ok(res, {
    settings: {
      storeName: s.storeName,
      storeLogo: s.storeLogo,
      address: s.address,
      phone: s.phone,
      email: s.email,
      currency: s.currency,
      deliveryCharge: s.deliveryCharge,
      freeDeliveryThreshold: s.freeDeliveryThreshold,
      returnPolicy: s.returnPolicy,
      returnWindowDays: s.returnWindowDays,
      onlinePaymentMethods: online,
    },
  });
});

// Seller/Admin: values the POS screen needs
exports.posSettings = asyncHandler(async (req, res) => {
  const s = await BusinessSetting.getSettings();
  return ok(res, {
    settings: {
      storeName: s.storeName,
      paymentMethods: s.paymentMethods.pos,
      maxSellerDiscountPercent: req.user.role === 'ADMIN' ? 100 : s.maxSellerDiscountPercent,
      allowCouponsOnPOS: s.allowCouponsOnPOS,
      lowStockThreshold: s.lowStockThreshold,
    },
  });
});

exports.getSettings = asyncHandler(async (req, res) => ok(res, { settings: await BusinessSetting.getSettings(), razorpayEnabled: config.razorpay.enabled }));

exports.updateSettings = asyncHandler(async (req, res) => {
  const s = await BusinessSetting.getSettings();
  const body = req.body;
  Object.assign(s, pick(body, FIELDS));
  NUMBER_FIELDS.forEach((k) => {
    if (body[k] !== undefined && body[k] !== '') {
      const n = Number(body[k]);
      if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `Invalid value for ${k}`);
      s[k] = n;
    }
  });
  BOOL_FIELDS.forEach((k) => {
    if (body[k] !== undefined) s[k] = toBool(body[k]);
  });
  if (body.posPaymentMethods !== undefined) {
    const list = toArray(body.posPaymentMethods).filter((m) => POS_METHODS.includes(m));
    if (!list.length) throw new ApiError(400, 'Enable at least one counter payment method');
    s.paymentMethods.pos = list;
  }
  if (body.onlinePaymentMethods !== undefined) {
    const list = toArray(body.onlinePaymentMethods).filter((m) => ONLINE_METHODS.includes(m));
    if (!list.length) throw new ApiError(400, 'Enable at least one online payment method');
    s.paymentMethods.online = list;
  }
  if (req.file) s.storeLogo = (await uploadImage(req.file, 'store')).url;
  await s.save();
  return ok(res, { settings: s }, 'Settings saved successfully');
});

// ---------- notifications (admin) ----------
exports.listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = { forRole: 'ADMIN' };
  if (req.query.unread === '1') filter.read = false;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ forRole: 'ADMIN', read: false }),
  ]);
  return paginated(res, items, { page, limit, total }, { unread });
});

exports.markNotificationsRead = asyncHandler(async (req, res) => {
  const filter = { forRole: 'ADMIN', read: false };
  if (req.params.id) filter._id = req.params.id;
  await Notification.updateMany(filter, { $set: { read: true } });
  return ok(res, {}, 'Marked as read');
});
