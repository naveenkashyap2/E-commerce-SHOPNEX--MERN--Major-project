const router = require('express').Router();
const c = require('../controllers/salesController');
const inv = require('../controllers/invoiceController');
const m = require('../validators/master');
const t = require('../validators/transaction');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.post('/pos/preview', authorize('ADMIN', 'SELLER'), t.quote, validate, c.previewPos);
router.post('/pos', authorize('ADMIN', 'SELLER'), t.posSale, validate, c.createPosSale);

router.get('/', authorize('ADMIN', 'SELLER'), c.listSales);
router.get('/export', authorize('ADMIN'), c.exportSales);
router.get('/counters', authorize('ADMIN'), c.counterOptions);
router.get('/:id', authorize('ADMIN', 'SELLER'), m.idParam(), validate, c.getSale);
router.get('/:id/invoice', m.idParam(), validate, inv.saleInvoice); // admin, own seller sale, or own customer purchase

module.exports = router;
