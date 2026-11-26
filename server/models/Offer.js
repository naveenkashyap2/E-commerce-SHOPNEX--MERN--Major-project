const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const offerSchema = new Schema(
  {
    name: { type: String, required: [true, 'Offer name is required'], trim: true, maxlength: 80 },
    couponCode: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]{3,20}$/, 'Coupon code must be 3-20 letters/numbers'],
    },
    description: { type: String, trim: true, maxlength: 300 },
    discountType: { type: String, enum: ['PERCENTAGE', 'FIXED'], required: true },
    // PERCENTAGE: 0-100 ; FIXED: integer paise
    discountValue: { type: Number, required: true, min: [0, 'Discount value cannot be negative'] },
    minimumOrderAmount: { type: Number, default: 0, min: 0, validate: isInt }, // paise
    maximumDiscount: { type: Number, default: 0, min: 0, validate: isInt }, // paise, 0 = no cap
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: { type: Date, required: [true, 'End date is required'] },
    usageLimit: { type: Number, default: 0, min: 0, validate: isInt }, // 0 = unlimited
    perCustomerLimit: { type: Number, default: 0, min: 0, validate: isInt }, // 0 = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    applicableCategories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    applicableItems: [{ type: Schema.Types.ObjectId, ref: 'Item' }],
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

offerSchema.pre('validate', function checkOffer(next) {
  if (this.discountType === 'PERCENTAGE' && this.discountValue > 100) {
    this.invalidate('discountValue', 'Percentage discount cannot exceed 100');
  }
  if (this.discountType === 'FIXED' && !Number.isInteger(this.discountValue)) {
    this.invalidate('discountValue', 'Fixed discount must be a whole number of paise');
  }
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'End date must not be before the start date');
  }
  next();
});

offerSchema.index({ status: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Offer', offerSchema);
