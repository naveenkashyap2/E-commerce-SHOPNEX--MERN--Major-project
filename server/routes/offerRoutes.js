const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/offerController');
const m = require('../validators/master');
const t = require('../validators/transaction');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/public', c.publicOffers);
router.post(
  '/validate',
  protect,
  t.lineItems,
  body('couponCode').trim().toUpperCase().notEmpty().withMessage('Enter a coupon code'),
  validate,
  c.validateOffer
);

router.use(protect, authorize('ADMIN'));
router.post('/', m.offer, validate, c.createOffer);
router.get('/', c.listOffers);
router.put('/:id', m.idParam(), m.offer, validate, c.updateOffer);
router.patch('/:id/status', m.idParam(), m.statusBody, validate, c.setOfferStatus);

module.exports = router;
