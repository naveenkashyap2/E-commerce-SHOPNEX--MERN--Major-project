const router = require('express').Router();
const c = require('../controllers/customerController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('ADMIN', 'SELLER'));

router.post('/', m.customer, validate, c.createCustomer);
router.get('/', c.listCustomers);
router.get('/:id', m.idParam(), validate, c.getCustomer);
router.put('/:id', m.idParam(), m.customer, validate, c.updateCustomer);
router.patch('/:id/status', authorize('ADMIN'), m.idParam(), m.statusBody, validate, c.setCustomerStatus);
router.get('/:id/history', m.idParam(), validate, c.customerHistory);

module.exports = router;
