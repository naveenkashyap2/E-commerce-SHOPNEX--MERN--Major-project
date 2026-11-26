const router = require('express').Router();
const c = require('../controllers/returnController');
const m = require('../validators/master');
const t = require('../validators/transaction');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.post('/', authorize('ADMIN', 'CUSTOMER'), t.createReturn, validate, c.createReturn);
router.get('/', authorize('ADMIN', 'CUSTOMER'), c.listReturns);
router.get('/lookup', authorize('ADMIN'), c.lookupSale);
router.get('/:id', authorize('ADMIN', 'CUSTOMER'), m.idParam(), validate, c.getReturn);
router.patch('/:id/status', authorize('ADMIN'), m.idParam(), t.returnStatus, validate, c.updateStatus);

module.exports = router;
