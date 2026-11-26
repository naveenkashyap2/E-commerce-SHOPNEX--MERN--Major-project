const Sequence = require('../models/Sequence');

/** Atomically increments and returns the next integer for a named sequence (allocated outside transactions). */
async function nextSequence(name) {
  const doc = await Sequence.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return doc.seq;
}

const pad = (n, width) => String(n).padStart(width, '0');

/** e.g. nextNumber('invoice', 'INV') -> "INV-000042" */
async function nextNumber(name, prefix, width = 6) {
  return `${prefix}-${pad(await nextSequence(name), width)}`;
}

module.exports = { nextSequence, nextNumber, pad };
