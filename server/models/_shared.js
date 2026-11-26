const mongoose = require('mongoose');

const { Schema } = mongoose;

const isInt = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

// Immutable snapshot of a customer at the time of sale
const customerSnapshotSchema = new Schema(
  {
    customerCode: String,
    name: String,
    mobile: String,
    email: String,
    address: String,
    city: String,
    state: String,
    pincode: String,
  },
  { _id: false }
);

// Immutable snapshot of one invoice line. All money is integer paise.
const lineItemSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: 'Item', required: true },
    productName: { type: String, required: true },
    itemId: String,
    sku: String,
    brand: String,
    categoryName: String,
    size: String,
    color: String,
    quantity: { type: Number, required: true, min: 1, validate: isInt },
    unitPrice: { type: Number, required: true, min: 0, validate: isInt },
    grossAmount: { type: Number, required: true, validate: isInt },
    itemDiscount: { type: Number, default: 0, validate: isInt },
    couponDiscount: { type: Number, default: 0, validate: isInt },
    manualDiscount: { type: Number, default: 0, validate: isInt },
    discount: { type: Number, default: 0, validate: isInt },
    taxRate: { type: Number, default: 0 },
    taxableAmount: { type: Number, default: 0, validate: isInt },
    tax: { type: Number, default: 0, validate: isInt },
    total: { type: Number, required: true, validate: isInt },
    // units reserved by return requests / completed returns (atomic guard against over-returning)
    returnedQuantity: { type: Number, default: 0, min: 0, validate: isInt },
  },
  { _id: false }
);

const paymentSummarySchema = new Schema(
  {
    method: { type: String, enum: ['CASH', 'UPI', 'CARD', 'COD', 'RAZORPAY', 'OTHER'], required: true },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'],
      default: 'PENDING',
    },
    amountPaid: { type: Number, default: 0, validate: isInt },
    payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    transactionReference: String,
    paidAt: Date,
  },
  { _id: false }
);

const addressSnapshotSchema = new Schema(
  { name: String, mobile: String, email: String, line1: String, line2: String, city: String, state: String, pincode: String },
  { _id: false }
);

module.exports = { isInt, customerSnapshotSchema, lineItemSchema, paymentSummarySchema, addressSnapshotSchema };
