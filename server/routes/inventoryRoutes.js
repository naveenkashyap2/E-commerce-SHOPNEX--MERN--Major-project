const router = require('express').Router();
const c = require('../controllers/inventoryController');
const m = require('../validators/master');
const t = require('../validators/transaction');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('ADMIN'));

router.get('/', c.listInventory);
router.get('/history', c.history);
router.get('/low-stock', c.lowStock);
router.get('/export', c.exportStock);
router.post('/stock-in', t.stockIn, validate, c.stockIn);
router.post('/adjustment', t.adjustment, validate, c.adjustment);
router.get('/:itemId', m.idParam('itemId'), validate, c.getItemInventory);

module.exports = router;
