const mongoose = require('mongoose');

const { Schema } = mongoose;

const addressSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    label: { type: String, trim: true, default: 'Home', maxlength: 30 },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    mobile: { type: String, required: true, match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'] },
    line1: { type: String, required: [true, 'Address is required'], trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, required: [true, 'City is required'], trim: true, maxlength: 80 },
    state: { type: String, required: [true, 'State is required'], trim: true, maxlength: 80 },
    pincode: { type: String, required: true, match: [/^\d{6}$/, 'Pincode must be 6 digits'] },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Address', addressSchema);
