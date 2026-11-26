const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/settingsController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

router.get('/public', c.publicSettings);
router.get('/pos', protect, authorize('ADMIN', 'SELLER'), c.posSettings);

router.get('/', protect, authorize('ADMIN'), c.getSettings);
router.put(
  '/',
  protect,
  authorize('ADMIN'),
  uploadSingle('storeLogo'),
  body('storeName').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Store name must be 2-80 characters'),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid store email'),
  body('invoicePrefix').optional().trim().toUpperCase().matches(/^[A-Z0-9]{2,8}$/).withMessage('Invoice prefix must be 2-8 letters/numbers'),
  body('orderPrefix').optional().trim().toUpperCase().matches(/^[A-Z0-9]{2,8}$/).withMessage('Order prefix must be 2-8 letters/numbers'),
  validate,
  c.updateSettings
);

module.exports = router;

// notifications are mounted separately (see app.js)
const notifications = require('express').Router();
notifications.use(protect, authorize('ADMIN'));
notifications.get('/', c.listNotifications);
notifications.patch('/read-all', c.markNotificationsRead);
notifications.patch('/:id/read', m.idParam(), validate, c.markNotificationsRead);
module.exports.notifications = notifications;
