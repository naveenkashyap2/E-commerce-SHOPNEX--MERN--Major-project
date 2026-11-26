const { body, param } = require('express-validator');
const { mobileField } = require('./auth');

const idParam = (name = 'id') => param(name).isMongoId().withMessage(`Invalid ${name}`);

const category = [
  body('categoryName').trim().isLength({ min: 2, max: 60 }).withMessage('Category name must be 2-60 characters'),
  body('categoryCode')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{2,12}$/)
    .withMessage('Category code must be 2-12 letters/numbers (e.g. CAT01)'),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

const statusBody = [body('status').isIn(['ACTIVE', 'INACTIVE']).withMessage('Status must be ACTIVE or INACTIVE')];

const item = (isUpdate = false) => [
  body('productName').trim().isLength({ min: 2, max: 120 }).withMessage('Product name must be 2-120 characters'),
  body('itemId')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{1,20}$/)
    .withMessage('Item ID may contain letters, numbers, - and _ (max 20)'),
  body('sku')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{2,30}$/)
    .withMessage('SKU may contain letters, numbers, - and _ (2-30)'),
  body('category').isMongoId().withMessage('Select a valid category'),
  body('purchasePrice').isInt({ min: 0 }).withMessage('Purchase price must be a non-negative amount'),
  body('sellingPrice').isInt({ min: 0 }).withMessage('Selling price must be a non-negative amount'),
  body('discount').optional({ values: 'falsy' }).isFloat({ min: 0, max: 100 }).withMessage('Discount must be 0-100%'),
  body('taxRate').optional({ values: 'falsy' }).isFloat({ min: 0, max: 100 }).withMessage('Tax must be 0-100%'),
  body('minimumStock').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Minimum stock cannot be negative'),
  ...(isUpdate
    ? []
    : [body('stock').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Stock cannot be negative')]),
];

const counter = [
  body('counterName').trim().isLength({ min: 2, max: 60 }).withMessage('Counter name must be 2-60 characters'),
  body('counterCode')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{2,12}$/)
    .withMessage('Counter code must be 2-12 letters/numbers (e.g. C01)'),
  body('assignedSeller').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid seller'),
];

const customer = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Customer name must be 2-80 characters'),
  mobileField(),
  body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  body('pincode').optional({ values: 'falsy' }).trim().matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
];

const offer = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Offer name must be 2-80 characters'),
  body('couponCode')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{3,20}$/)
    .withMessage('Coupon code must be 3-20 letters/numbers'),
  body('discountType').isIn(['PERCENTAGE', 'FIXED']).withMessage('Discount type must be PERCENTAGE or FIXED'),
  body('discountValue').isFloat({ min: 0 }).withMessage('Discount value must be a non-negative number'),
  body('minimumOrderAmount').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Invalid minimum order amount'),
  body('maximumDiscount').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Invalid maximum discount'),
  body('startDate').isISO8601().withMessage('Start date is required'),
  body('endDate').isISO8601().withMessage('End date is required'),
  body('usageLimit').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Invalid usage limit'),
  body('perCustomerLimit').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Invalid per-customer limit'),
];

module.exports = { idParam, category, statusBody, item, counter, customer, offer };
