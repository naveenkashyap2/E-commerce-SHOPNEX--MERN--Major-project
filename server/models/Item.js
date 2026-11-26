const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const itemSchema = new Schema(
  {
    productName: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 2, maxlength: 120 },
    itemId: {
      type: String,
      required: [true, 'Item ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]{1,20}$/, 'Item ID may contain letters, numbers, - and _ (max 20)'],
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]{2,30}$/, 'SKU may contain letters, numbers, - and _ (2-30)'],
    },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'], index: true },
    brand: { type: String, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 2000 },
    images: [String],
    // integer paise
    purchasePrice: { type: Number, required: true, min: [0, 'Purchase price cannot be negative'], validate: isInt },
    sellingPrice: { type: Number, required: true, min: [0, 'Selling price cannot be negative'], validate: isInt },
    // percentages
    discount: { type: Number, default: 0, min: [0, 'Discount cannot be negative'], max: [100, 'Discount cannot exceed 100%'] },
    taxRate: { type: Number, default: 0, min: [0, 'Tax cannot be negative'], max: [100, 'Tax cannot exceed 100%'] },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'], validate: isInt },
    minimumStock: { type: Number, default: 5, min: [0, 'Minimum stock cannot be negative'], validate: isInt },
    sizes: [String],
    colors: [String],
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'], default: 'ACTIVE', index: true },
  },
  { timestamps: true }
);

itemSchema.index({ productName: 1 });
itemSchema.index({ brand: 1 });
itemSchema.index({ sellingPrice: 1 });
itemSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('Item', itemSchema);
