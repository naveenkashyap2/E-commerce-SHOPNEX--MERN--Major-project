const mongoose = require('mongoose');

const { Schema } = mongoose;

const counterSchema = new Schema(
  {
    counterName: { type: String, required: [true, 'Counter name is required'], trim: true, minlength: 2, maxlength: 60 },
    counterCode: {
      type: String,
      required: [true, 'Counter code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]{2,12}$/, 'Counter code must be 2-12 letters/numbers (e.g. C01)'],
    },
    location: { type: String, trim: true, maxlength: 120 },
    assignedSeller: { type: Schema.Types.ObjectId, ref: 'User' },
    description: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

// a seller can be assigned to at most one counter
counterSchema.index(
  { assignedSeller: 1 },
  { unique: true, partialFilterExpression: { assignedSeller: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Counter', counterSchema);
