const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const paymentSchema = new Schema(
  {
    paymentReference: { type: String, required: true, unique: true },
    kind: { type: String, enum: ['PAYMENT', 'REFUND'], default: 'PAYMENT', index: true },
    sale: { type: Schema.Types.ObjectId, ref: 'Sale', index: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', index: true },
    returnRef: { type: Schema.Types.ObjectId, ref: 'Return' },
    refundOf: { type: Schema.Types.ObjectId, ref: 'Payment' },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount: { type: Number, required: true, min: 0, validate: isInt }, // paise
    method: { type: String, enum: ['CASH', 'UPI', 'CARD', 'COD', 'RAZORPAY', 'OTHER'], required: true },
    // PAYMENT: PENDING|SUCCESS|FAILED|REFUNDED|PARTIALLY_REFUNDED ; REFUND: PENDING|SUCCESS|FAILED
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    transactionId: String,
    gatewayOrderId: { type: String, index: true, sparse: true },
    gatewayReference: { type: String, unique: true, sparse: true },
    paidAt: Date,
    notes: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
