const User = require('../models/User');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/token');
const { uploadImage } = require('../config/cloudinary');
const { ensureCustomerForUser } = require('../services/customerService');

const loadMe = async (user) => {
  await user.populate('assignedCounter', 'counterName counterCode location status');
  const data = { user };
  if (user.role === 'CUSTOMER') {
    const c = await ensureCustomerForUser(user);
    data.customer = { _id: c._id, customerCode: c.customerCode };
  }
  return data;
};

// POST /api/auth/register - public signup ALWAYS creates a CUSTOMER
exports.register = asyncHandler(async (req, res) => {
  const { name, username, email, mobile, password } = req.body;

  const dup = await User.findOne({ $or: [{ email }, { username }, { mobile }] });
  if (dup) {
    const field = dup.email === email ? 'Email' : dup.username === username ? 'Username' : 'Mobile number';
    throw new ApiError(409, `${field} is already registered`, [{ field: field.toLowerCase().split(' ')[0], message: `${field} is already registered` }]);
  }
  const linked = await Customer.findOne({ mobile });
  if (linked && linked.user) throw new ApiError(409, 'Mobile number is already registered', [{ field: 'mobile', message: 'Mobile number is already registered' }]);

  let profileImage;
  if (req.file) profileImage = (await uploadImage(req.file, 'profiles')).url;

  const user = await User.create({ name, username, email, mobile, password, profileImage, role: 'CUSTOMER' });
  try {
    await ensureCustomerForUser(user);
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  setAuthCookie(res, signToken(user));
  return created(res, await loadMe(user), 'Account created successfully');
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier).trim().toLowerCase();
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) throw new ApiError(401, 'Invalid email/username or password');
  if (user.status !== 'ACTIVE') throw new ApiError(403, 'Your account is inactive. Please contact the store admin.');
  setAuthCookie(res, signToken(user));
  return ok(res, await loadMe(user), 'Logged in successfully');
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return ok(res, {}, 'Logged out successfully');
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => ok(res, await loadMe(req.user)));

// PATCH /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  if (req.body.currentPassword === req.body.newPassword) throw new ApiError(400, 'New password must be different from the current password');
  user.password = req.body.newPassword;
  await user.save();
  setAuthCookie(res, signToken(user));
  return ok(res, {}, 'Password changed successfully');
});
