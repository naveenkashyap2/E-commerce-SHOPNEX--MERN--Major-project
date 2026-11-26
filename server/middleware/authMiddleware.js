const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE_NAME } = require('../utils/token');

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

async function resolveUser(req) {
  const token = extractToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    throw new ApiError(
      401,
      err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token'
    );
  }
  const user = await User.findById(payload.id);
  if (!user || user.status !== 'ACTIVE') throw new ApiError(401, 'Account not found or inactive');
  return user;
}

const protect = asyncHandler(async (req, res, next) => {
  const user = await resolveUser(req);
  if (!user) throw new ApiError(401, 'Authentication required. Please log in.');
  req.user = user;
  next();
});

// Public endpoints that behave differently for logged-in users (never fails)
const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    req.user = (await resolveUser(req)) || undefined;
  } catch (err) {
    req.user = undefined;
  }
  next();
});

module.exports = { protect, optionalAuth };
