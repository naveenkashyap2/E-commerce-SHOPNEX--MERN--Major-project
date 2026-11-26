const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const returnedItemSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: 'Item', required: true },
    lineIndex: { type: Number, required: true, min: 0, validate: isInt },
    productName: String,
    itemId: String,
    sku: String,
    soldQuantity: { type: Number, validate: isInt },
    quantity: { type: Number, required: true, min: 1, validate: isInt },
    refundAmount: { type: Number, required: true, min: 0, validate: isInt },
  },
  { _id: false }
);

const returnSchema = new Schema(
  {
    returnNumber: { type: String, required: true, unique: true },
    sale: { type: Schema.Types.ObjectId, ref: 'Sale', required: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    invoiceNumber: String,
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    customerName: String,
    returnedItems: { type: [returnedItemSchema], validate: [(v) => v.length > 0, 'Select at least one item'] },
    refundAmount: { type: Number, required: true, min: 0, validate: isInt },
    reason: { type: String, required: [true, 'Return reason is required'], trim: true, maxlength: 300 },
    restock: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED'],
      default: 'REQUESTED',
      index: true,
    },
    statusHistory: [
      {
        status: String,
        note: String,
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    refundPayment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    completedAt: Date,
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

returnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema);
