const router = require('express').Router();
const c = require('../controllers/orderController');
const inv = require('../controllers/invoiceController');
const m = require('../validators/master');
const t = require('../validators/transaction');
const validate = require('../middleware/validateMiddleware');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.post('/quote', optionalAuth, t.quote, validate, c.quote);

router.use(protect);
router.post('/', authorize('CUSTOMER'), t.placeOrder, validate, c.placeOrder);
router.get('/my', authorize('CUSTOMER'), c.myOrders);
router.get('/', authorize('ADMIN'), c.listOrders);
router.get('/:id', authorize('ADMIN', 'CUSTOMER'), m.idParam(), validate, c.getOrder);
router.patch('/:id/status', authorize('ADMIN'), m.idParam(), t.orderStatus, validate, c.updateStatus);
router.patch('/:id/cancel', authorize('ADMIN', 'CUSTOMER'), m.idParam(), validate, c.cancel);
router.get('/:id/invoice', authorize('ADMIN', 'CUSTOMER'), m.idParam(), validate, inv.orderInvoice);

module.exports = router;
