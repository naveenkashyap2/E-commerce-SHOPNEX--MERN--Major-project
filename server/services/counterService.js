const Counter = require('../models/Counter');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Assigns (or clears, with null) the seller of a counter document, keeping
 * Counter.assignedSeller and User.assignedCounter in sync. Caller saves `counter`.
 */
async function assignSeller(counter, sellerId) {
  const previous = counter.assignedSeller ? String(counter.assignedSeller) : null;

  if (sellerId) {
    const seller = await User.findOne({ _id: sellerId, role: 'SELLER' });
    if (!seller) throw new ApiError(400, 'Selected seller is invalid');
    if (seller.status !== 'ACTIVE') throw new ApiError(400, 'Selected seller is inactive');
    // a seller can sit at only one counter
    await Counter.updateMany({ assignedSeller: seller._id, _id: { $ne: counter._id } }, { $unset: { assignedSeller: 1 } });
    await User.updateOne({ _id: seller._id }, { $set: { assignedCounter: counter._id } });
  }
  if (previous && previous !== String(sellerId || '')) {
    await User.updateOne({ _id: previous, assignedCounter: counter._id }, { $unset: { assignedCounter: 1 } });
  }
  counter.assignedSeller = sellerId || undefined;
}

module.exports = { assignSeller };
