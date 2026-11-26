const mongoose = require('mongoose');

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    forRole: { type: String, enum: ['ADMIN', 'SELLER', 'CUSTOMER'], default: 'ADMIN', index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    kind: { type: String, enum: ['LOW_STOCK', 'ORDER', 'RETURN', 'SYSTEM'], default: 'SYSTEM' },
    title: { type: String, required: true, maxlength: 120 },
    message: { type: String, maxlength: 300 },
    refType: String,
    refId: Schema.Types.ObjectId,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ forRole: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
