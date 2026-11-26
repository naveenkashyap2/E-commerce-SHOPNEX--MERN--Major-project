const User = require('../models/User');
const Customer = require('../models/Customer');
const Counter = require('../models/Counter');
const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination } = require('../utils/helpers');
const { uploadImage } = require('../config/cloudinary');
const { ensureCustomerForUser } = require('../services/customerService');
const { assignSeller } = require('../services/counterService');

// ---------- own profile ----------
exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { name, email, mobile } = req.body;

  if (email && email !== user.email && (await User.exists({ email, _id: { $ne: user._id } }))) throw new ApiError(409, 'Email is already in use');
  if (mobile && mobile !== user.mobile && (await User.exists({ mobile, _id: { $ne: user._id } }))) throw new ApiError(409, 'Mobile number is already in use');

  if (name) user.name = name;
  if (email) user.email = email;
  if (mobile) user.mobile = mobile;
  if (req.file) user.profileImage = (await uploadImage(req.file, 'profiles')).url;

  if (user.role === 'CUSTOMER') {
    const customer = await ensureCustomerForUser(user);
    if (mobile && mobile !== customer.mobile && (await Customer.exists({ mobile, _id: { $ne: customer._id } }))) {
      throw new ApiError(409, 'Mobile number is already in use');
    }
    if (name) customer.name = name;
    if (email) customer.email = email;
    if (mobile) customer.mobile = mobile;
    if (user.profileImage) customer.profileImage = user.profileImage;
    await customer.save();
  }
  await user.save();
  await user.populate('assignedCounter', 'counterName counterCode location status');
  return ok(res, { user }, 'Profile updated successfully');
});

// ---------- admin: staff management ----------
exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  filter.role = ['ADMIN', 'SELLER', 'CUSTOMER'].includes(req.query.role) ? req.query.role : { $in: ['ADMIN', 'SELLER'] };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { username: rx }, { email: rx }, { mobile: rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).populate('assignedCounter', 'counterName counterCode').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('assignedCounter', 'counterName counterCode');
  if (!user) throw new ApiError(404, 'User not found');
  return ok(res, { user });
});

exports.createUser = asyncHandler(async (req, res) => {
  const { name, username, email, mobile, password, role, assignedCounter } = req.body;
  const user = await User.create({ name, username, email, mobile, password, role });
  if (role === 'SELLER' && assignedCounter) {
    const counter = await Counter.findById(assignedCounter);
    if (!counter) throw new ApiError(400, 'Selected counter does not exist');
    await assignSeller(counter, user._id);
    await counter.save();
  }
  await user.populate('assignedCounter', 'counterName counterCode');
  return created(res, { user }, `${role === 'ADMIN' ? 'Admin' : 'Seller'} created successfully`);
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'CUSTOMER') throw new ApiError(400, 'Customers are managed from the Customers module');

  const { name, email, mobile, newPassword, assignedCounter } = req.body;
  if (name) user.name = name;
  if (email) user.email = email;
  if (mobile) user.mobile = mobile;
  if (newPassword) user.password = newPassword;
  await user.save();

  if (user.role === 'SELLER' && assignedCounter !== undefined) {
    const current = await Counter.findOne({ assignedSeller: user._id });
    if (current && String(current._id) !== String(assignedCounter)) {
      await assignSeller(current, null);
      await current.save();
    }
    if (assignedCounter) {
      const counter = await Counter.findById(assignedCounter);
      if (!counter) throw new ApiError(400, 'Selected counter does not exist');
      await assignSeller(counter, user._id);
      await counter.save();
    }
  }
  const fresh = await User.findById(user._id).populate('assignedCounter', 'counterName counterCode');
  return ok(res, { user: fresh }, 'User updated successfully');
});

exports.setUserStatus = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'You cannot change your own status');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.status = req.body.status;
  await user.save();
  return ok(res, { user }, `User ${user.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});

// ---------- customer: delivery addresses ----------
async function myCustomer(req) {
  return ensureCustomerForUser(req.user);
}

const addressFields = (b) => ({
  label: b.label || 'Home',
  name: b.name,
  mobile: b.mobile,
  line1: b.line1,
  line2: b.line2,
  city: b.city,
  state: b.state,
  pincode: b.pincode,
});

exports.listAddresses = asyncHandler(async (req, res) => {
  const customer = await myCustomer(req);
  const items = await Address.find({ customer: customer._id }).sort({ isDefault: -1, createdAt: -1 });
  return ok(res, { items });
});

exports.createAddress = asyncHandler(async (req, res) => {
  const customer = await myCustomer(req);
  const count = await Address.countDocuments({ customer: customer._id });
  if (count >= 10) throw new ApiError(400, 'You can save up to 10 addresses');
  const makeDefault = Boolean(req.body.isDefault) || count === 0;
  if (makeDefault) await Address.updateMany({ customer: customer._id }, { $set: { isDefault: false } });
  const address = await Address.create({ ...addressFields(req.body), customer: customer._id, isDefault: makeDefault });
  await Customer.updateOne({ _id: customer._id }, { $addToSet: { addresses: address._id } });
  return created(res, { address }, 'Address saved');
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const customer = await myCustomer(req);
  const address = await Address.findOne({ _id: req.params.id, customer: customer._id });
  if (!address) throw new ApiError(404, 'Address not found');
  Object.assign(address, addressFields(req.body));
  if (req.body.isDefault) {
    await Address.updateMany({ customer: customer._id, _id: { $ne: address._id } }, { $set: { isDefault: false } });
    address.isDefault = true;
  }
  await address.save();
  return ok(res, { address }, 'Address updated');
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const customer = await myCustomer(req);
  const address = await Address.findOneAndDelete({ _id: req.params.id, customer: customer._id });
  if (!address) throw new ApiError(404, 'Address not found');
  await Customer.updateOne({ _id: customer._id }, { $pull: { addresses: address._id } });
  if (address.isDefault) {
    const next = await Address.findOne({ customer: customer._id }).sort({ createdAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
  return ok(res, {}, 'Address removed');
});
