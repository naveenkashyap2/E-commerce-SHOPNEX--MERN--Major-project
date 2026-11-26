const Counter = require('../models/Counter');
const Sale = require('../models/Sale');
const BusinessSetting = require('../models/BusinessSetting');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, pick } = require('../utils/helpers');
const { assignSeller } = require('../services/counterService');

const FIELDS = ['counterName', 'counterCode', 'location', 'description'];
const populateSeller = (q) => q.populate('assignedSeller', 'name username mobile status');

async function salesStats(counterIds) {
  const rows = await Sale.aggregate([
    { $match: { counter: { $in: counterIds }, status: { $ne: 'CANCELLED' } } },
    { $group: { _id: '$counter', sales: { $sum: 1 }, revenue: { $sum: '$grandTotal' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

exports.createCounter = asyncHandler(async (req, res) => {
  const settings = await BusinessSetting.getSettings();
  const status = req.body.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  if (settings.requireSellerOnCounter && status === 'ACTIVE' && !req.body.assignedSeller) {
    throw new ApiError(400, 'An active counter must have an assigned seller');
  }
  const counter = new Counter({ ...pick(req.body, FIELDS), status });
  if (req.body.assignedSeller) await assignSeller(counter, req.body.assignedSeller);
  await counter.save();
  await populateSeller(counter);
  return created(res, { counter }, 'Counter created successfully');
});

exports.listCounters = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 200 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ counterName: rx }, { counterCode: rx }, { location: rx }];
  }
  const [rows, total] = await Promise.all([
    populateSeller(Counter.find(filter).sort({ counterCode: 1 }).skip(skip).limit(limit)).lean(),
    Counter.countDocuments(filter),
  ]);
  const stats = await salesStats(rows.map((c) => c._id));
  const items = rows.map((c) => ({
    ...c,
    salesCount: (stats.get(String(c._id)) || {}).sales || 0,
    revenue: (stats.get(String(c._id)) || {}).revenue || 0,
  }));
  return paginated(res, items, { page, limit, total });
});

// GET /api/counters/my  (seller: the counter assigned to me)
exports.myCounter = asyncHandler(async (req, res) => {
  const counter = await Counter.findOne({ assignedSeller: req.user._id });
  return ok(res, { counter: counter || null });
});

exports.getCounter = asyncHandler(async (req, res) => {
  const counter = await populateSeller(Counter.findById(req.params.id)).lean();
  if (!counter) throw new ApiError(404, 'Counter not found');
  const stats = await salesStats([counter._id]);
  const s = stats.get(String(counter._id)) || {};
  return ok(res, { counter: { ...counter, salesCount: s.sales || 0, revenue: s.revenue || 0 } });
});

exports.updateCounter = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) throw new ApiError(404, 'Counter not found');
  Object.assign(counter, pick(req.body, FIELDS));
  if (req.body.assignedSeller !== undefined) {
    await assignSeller(counter, req.body.assignedSeller || null);
  }
  const settings = await BusinessSetting.getSettings();
  if (settings.requireSellerOnCounter && counter.status === 'ACTIVE' && !counter.assignedSeller) {
    throw new ApiError(400, 'An active counter must have an assigned seller');
  }
  await counter.save();
  await populateSeller(counter);
  return ok(res, { counter }, 'Counter updated successfully');
});

exports.setCounterStatus = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) throw new ApiError(404, 'Counter not found');
  if (req.body.status === 'ACTIVE') {
    const settings = await BusinessSetting.getSettings();
    if (settings.requireSellerOnCounter && !counter.assignedSeller) {
      throw new ApiError(400, 'Assign a seller before activating this counter');
    }
  }
  counter.status = req.body.status;
  await counter.save();
  await populateSeller(counter);
  return ok(res, { counter }, `Counter ${counter.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});
