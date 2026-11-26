const router = require('express').Router();
const c = require('../controllers/paymentController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Gateway -> server (authenticated by signature, not by cookie)
router.post('/webhook', c.webhook);

router.use(protect);
router.post('/verify', authorize('CUSTOMER', 'ADMIN'), c.verify);

router.get('/', authorize('ADMIN'), c.listPayments);
router.get('/:id', authorize('ADMIN'), m.idParam(), validate, c.getPayment);
router.post('/:id/collect', authorize('ADMIN'), m.idParam(), validate, c.collect);
router.post('/:id/confirm-refund', authorize('ADMIN'), m.idParam(), validate, c.confirmRefund);

module.exports = router;
