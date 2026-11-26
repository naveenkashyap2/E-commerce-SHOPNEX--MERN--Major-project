const Offer = require('../models/Offer');
const Sale = require('../models/Sale');
const ApiError = require('../utils/ApiError');

/** Loads a coupon and verifies status, validity period, global and per-customer usage limits. */
async function findValidOffer(code, { customerId } = {}) {
  const offer = await Offer.findOne({ couponCode: String(code || '').trim().toUpperCase() });
  if (!offer || offer.status !== 'ACTIVE') throw new ApiError(400, 'Invalid or inactive coupon code');
  const now = new Date();
  if (now < offer.startDate) throw new ApiError(400, 'This coupon is not valid yet');
  if (now > offer.endDate) throw new ApiError(400, 'This coupon has expired');
  if (offer.usageLimit > 0 && offer.usedCount >= offer.usageLimit) throw new ApiError(400, 'This coupon has reached its usage limit');
  if (offer.perCustomerLimit > 0 && customerId) {
    const used = await Sale.countDocuments({ customer: customerId, offer: offer._id, status: { $ne: 'CANCELLED' } });
    if (used >= offer.perCustomerLimit) throw new ApiError(400, 'You have already used this coupon the maximum number of times');
  }
  return offer;
}

/** Atomically consumes one use of a coupon (fails if the global limit was hit concurrently). */
async function consumeOffer(offerId, ctx) {
  const updated = await Offer.findOneAndUpdate(
    { _id: offerId, $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
    { $inc: { usedCount: 1 } },
    { new: true, session: ctx.session }
  );
  if (!updated) throw new ApiError(409, 'This coupon has reached its usage limit');
  ctx.undo(() => Offer.updateOne({ _id: offerId }, { $inc: { usedCount: -1 } }));
  return updated;
}

async function releaseOffer(offerId, ctx) {
  await Offer.updateOne({ _id: offerId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session: ctx.session });
}

module.exports = { findValidOffer, consumeOffer, releaseOffer };
