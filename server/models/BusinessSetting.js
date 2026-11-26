const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const settingSchema = new Schema(
  {
    key: { type: String, default: 'default', unique: true },
    storeName: { type: String, default: 'My Retail Store', trim: true, maxlength: 80 },
    storeLogo: String,
    address: { type: String, default: '', trim: true, maxlength: 300 },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    gstin: { type: String, default: '', trim: true, uppercase: true, maxlength: 20 },
    currency: { type: String, default: 'INR' },
    taxEnabled: { type: Boolean, default: true },
    invoicePrefix: { type: String, default: 'INV', trim: true, uppercase: true, match: /^[A-Z0-9]{2,8}$/ },
    orderPrefix: { type: String, default: 'ORD', trim: true, uppercase: true, match: /^[A-Z0-9]{2,8}$/ },
    lowStockThreshold: { type: Number, default: 5, min: 0, validate: isInt },
    deliveryCharge: { type: Number, default: 0, min: 0, validate: isInt }, // paise
    freeDeliveryThreshold: { type: Number, default: 0, min: 0, validate: isInt }, // paise, 0 = never free
    returnPolicy: { type: String, default: 'Items can be returned within 7 days of delivery in original condition.' },
    returnWindowDays: { type: Number, default: 7, min: 0, validate: isInt },
    paymentMethods: {
      pos: { type: [String], default: ['CASH', 'UPI', 'CARD', 'OTHER'] },
      online: { type: [String], default: ['COD', 'UPI', 'RAZORPAY'] },
    },
    maxSellerDiscountPercent: { type: Number, default: 10, min: 0, max: 100 },
    allowCouponsOnPOS: { type: Boolean, default: true },
    requireSellerOnCounter: { type: Boolean, default: false },
  },
  { timestamps: true }
);

settingSchema.statics.getSettings = function getSettings() {
  return this.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('BusinessSetting', settingSchema);
