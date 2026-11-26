const mongoose = require('mongoose');

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    categoryName: { type: String, required: [true, 'Category name is required'], trim: true, minlength: 2, maxlength: 60 },
    categoryCode: {
      type: String,
      required: [true, 'Category code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9_-]{2,12}$/, 'Category code must be 2-12 letters/numbers (e.g. CAT01)'],
    },
    description: { type: String, trim: true, maxlength: 500 },
    image: String,
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

// case-insensitive unique category names
categorySchema.index({ categoryName: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Category', categorySchema);
