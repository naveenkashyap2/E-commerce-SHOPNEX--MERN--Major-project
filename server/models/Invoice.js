const mongoose = require('mongoose');
const { customerSnapshotSchema, lineItemSchema, addressSnapshotSchema } = require('./_shared');

const { Schema } = mongoose;

const invoiceSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    sale: { type: Schema.Types.ObjectId, ref: 'Sale', required: true, unique: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    saleType: { type: String, enum: ['ONLINE', 'COUNTER'] },
    customerSnapshot: customerSnapshotSchema,
    shippingAddressSnapshot: addressSnapshotSchema,
    itemsSnapshot: [lineItemSchema],
    totalsSnapshot: {
      subtotal: Number,
      discount: Number,
      tax: Number,
      deliveryCharge: Number,
      grandTotal: Number,
    },
    paymentMethod: String,
    sellerSnapshot: { name: String, username: String },
    counterSnapshot: { counterName: String, counterCode: String, location: String },
    storeSnapshot: {
      storeName: String,
      storeLogo: String,
      address: String,
      phone: String,
      email: String,
      gstin: String,
      returnPolicy: String,
    },
    issuedAt: { type: Date, default: Date.now },
    pdfReference: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Invoice', invoiceSchema);
