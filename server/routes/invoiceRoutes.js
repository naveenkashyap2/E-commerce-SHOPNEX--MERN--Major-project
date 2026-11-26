const router = require('express').Router();
const c = require('../controllers/invoiceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', protect, authorize('ADMIN'), c.listInvoices);

module.exports = router;
