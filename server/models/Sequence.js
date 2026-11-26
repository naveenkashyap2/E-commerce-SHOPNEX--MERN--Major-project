const mongoose = require('mongoose');

// Atomic counters used for invoice / order / return / payment / customer numbers.
const sequenceSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model('Sequence', sequenceSchema);
