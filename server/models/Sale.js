const mongoose = require('mongoose');
const {
  isInt,
  customerSnapshotSchema,
  lineItemSchema,
  paymentSummarySchema,
  addressSnapshotSchema,
} = require('./_shared');

const { Schema } = mongoose;

const saleSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    saleType: { type: String, enum: ['ONLINE', 'COUNTER'], required: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    customerSnapshot: customerSnapshotSchema,
    itemsSnapshot: { type: [lineItemSchema], validate: [(v) => v.length > 0, 'Sale must have at least one item'] },
    shippingAddressSnapshot: addressSnapshotSchema,
    subtotal: { type: Number, required: true, validate: isInt }, // gross before discounts
    discount: { type: Number, default: 0, validate: isInt },
    tax: { type: Number, default: 0, validate: isInt },
    deliveryCharge: { type: Number, default: 0, validate: isInt },
    grandTotal: { type: Number, required: true, validate: isInt },
    couponCode: String,
    offer: { type: Schema.Types.ObjectId, ref: 'Offer' },
    manualDiscountPercent: { type: Number, default: 0 },
    payment: paymentSummarySchema,
    seller: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    sellerSnapshot: { name: String, username: String },
    counter: { type: Schema.Types.ObjectId, ref: 'Counter', index: true },
    counterSnapshot: { counterName: String, counterCode: String, location: String },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    orderNumber: String,
    status: {
      type: String,
      enum: ['COMPLETED', 'CANCELLED', 'PARTIALLY_RETURNED', 'RETURNED'],
      default: 'COMPLETED',
      index: true,
    },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

saleSchema.index({ createdAt: -1 });
saleSchema.index({ 'customerSnapshot.mobile': 1 });
saleSchema.index({ 'payment.status': 1 });

module.exports = mongoose.model('Sale', saleSchema);
