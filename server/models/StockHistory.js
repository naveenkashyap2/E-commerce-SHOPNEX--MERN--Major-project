const mongoose = require('mongoose');
const { isInt } = require('./_shared');

const { Schema } = mongoose;

const stockHistorySchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    movementType: {
      type: String,
      enum: [
        'PURCHASE_IN',
        'SALE_OUT',
        'RETURN_IN',
        'ADJUSTMENT_IN',
        'ADJUSTMENT_OUT',
        'ORDER_RESERVATION',
        'ORDER_RELEASE',
      ],
      required: true,
    },
    quantity: { type: Number, required: true, min: 1, validate: isInt },
    previousStock: { type: Number, required: true, validate: isInt },
    newStock: { type: Number, required: true, min: 0, validate: isInt },
    referenceType: { type: String, enum: ['SALE', 'ORDER_CANCEL', 'RETURN', 'MANUAL'], default: 'MANUAL' },
    referenceId: { type: Schema.Types.ObjectId },
    reason: { type: String, trim: true, maxlength: 300 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// the same transaction can never move the same item's stock twice in the same way
stockHistorySchema.index(
  { item: 1, referenceType: 1, referenceId: 1, movementType: 1 },
  { unique: true, partialFilterExpression: { referenceId: { $type: 'objectId' } } }
);
stockHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('StockHistory', stockHistorySchema);
