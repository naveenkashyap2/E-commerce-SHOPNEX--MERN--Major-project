const config = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'Something went wrong. Please try again.';
  let errors = err.errors || [];

  if (err.name === 'ValidationError' && err.errors && !err.isOperational) {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
    errors = [];
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    const label = { email: 'Email', username: 'Username', mobile: 'Mobile number', itemId: 'Item ID', sku: 'SKU',
      categoryCode: 'Category code', categoryName: 'Category name', counterCode: 'Counter code',
      couponCode: 'Coupon code', assignedSeller: 'Seller assignment' }[field] || field;
    message = `${label} already exists`;
    errors = [{ field, message }];
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Invalid or expired session. Please log in again.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (err.name === 'MongoServerSelectionError' || err.name === 'MongoNetworkError') {
    status = 503;
    message = 'Database is unavailable. Please try again shortly.';
  }

  if (status >= 500 && !config.isTest) console.error(`[error] ${req.method} ${req.originalUrl}:`, err);

  res.status(status).json({ success: false, message, errors });
};

module.exports = { notFound, errorHandler };
