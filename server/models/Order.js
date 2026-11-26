const mongoose = require('mongoose');
const {
  isInt,
  customerSnapshotSchema,
  lineItemSchema,
  paymentSummarySchema,
  addressSnapshotSchema,
} = require('./_shared');
const { ORDER_STATUSES } = require('../utils/orderStatus');

const { Schema } = mongoose;

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    customerSnapshot: customerSnapshotSchema,
    itemsSnapshot: { type: [lineItemSchema], validate: [(v) => v.length > 0, 'Order must have at least one item'] },
    shippingAddressSnapshot: addressSnapshotSchema,
    subtotal: { type: Number, required: true, validate: isInt },
    discount: { type: Number, default: 0, validate: isInt },
    tax: { type: Number, default: 0, validate: isInt },
    deliveryCharge: { type: Number, default: 0, validate: isInt },
    grandTotal: { type: Number, required: true, validate: isInt },
    couponCode: String,
    offer: { type: Schema.Types.ObjectId, ref: 'Offer' },
    payment: paymentSummarySchema,
    orderStatus: { type: String, enum: ORDER_STATUSES, default: 'PENDING', index: true },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        note: String,
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
    sale: { type: Schema.Types.ObjectId, ref: 'Sale' },
    deliveredAt: Date,
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
