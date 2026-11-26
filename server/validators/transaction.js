const { body } = require('express-validator');
const { mobileField } = require('./auth');

const lineItems = [
  body('items').isArray({ min: 1, max: 100 }).withMessage('Add at least one product'),
  body('items.*.itemId').isMongoId().withMessage('Invalid product'),
  body('items.*.quantity').isInt({ min: 1, max: 9999 }).withMessage('Quantity must be a whole number of at least 1').toInt(),
];

const quote = [
  ...lineItems,
  body('couponCode').optional({ values: 'falsy' }).trim().toUpperCase().isLength({ max: 20 }),
  body('manualDiscountPercent').optional({ values: 'falsy' }).isFloat({ min: 0, max: 100 }).toFloat(),
];

const posSale = [
  ...quote,
  body('customerId').isMongoId().withMessage('Select or create a customer'),
  body('counterId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid counter'),
  body('payment.method').isIn(['CASH', 'UPI', 'CARD', 'OTHER']).withMessage('Select a valid payment method'),
  body('payment.transactionReference').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),
];

const placeOrder = [
  ...quote,
  body('payment.method').isIn(['COD', 'UPI', 'RAZORPAY']).withMessage('Select a valid payment method'),
  body('shipping.name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Enter the recipient name'),
  mobileField('shipping.mobile').optional(),
  body('shipping.pincode').optional().trim().matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
  body('addressId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid address'),
];

const stockIn = [
  body('itemId').isMongoId().withMessage('Select a product'),
  body('quantity').isInt({ min: 1, max: 1000000 }).withMessage('Quantity must be a whole number of at least 1').toInt(),
  body('reason').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
];

const adjustment = [
  body('itemId').isMongoId().withMessage('Select a product'),
  body('type').isIn(['IN', 'OUT']).withMessage('Type must be IN or OUT'),
  body('quantity').isInt({ min: 1, max: 1000000 }).withMessage('Quantity must be a whole number of at least 1').toInt(),
  body('reason').trim().notEmpty().withMessage('A reason is required for stock adjustments').isLength({ max: 300 }),
];

const createReturn = [
  body('saleId').isMongoId().withMessage('Select the original sale'),
  body('items').isArray({ min: 1 }).withMessage('Select at least one item to return'),
  body('items.*.lineIndex').isInt({ min: 0 }).withMessage('Invalid product line').toInt(),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Return quantity must be at least 1').toInt(),
  body('reason').trim().isLength({ min: 3, max: 300 }).withMessage('Enter a return reason'),
  body('restock').optional().isBoolean().toBoolean(),
];

const returnStatus = [
  body('status').isIn(['APPROVED', 'REJECTED', 'COMPLETED']).withMessage('Invalid return status'),
  body('restock').optional().isBoolean().toBoolean(),
];

const orderStatus = [body('status').notEmpty().withMessage('Status is required')];

module.exports = { lineItems, quote, posSale, placeOrder, stockIn, adjustment, createReturn, returnStatus, orderStatus };
