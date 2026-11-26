const router = require('express').Router();
const c = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', c.dashboard);
router.get('/sales', c.sales);
router.get('/products', c.products);
router.get('/customers', c.customers);
router.get('/sellers', c.sellers);
router.get('/counters', c.counters);
router.get('/inventory', c.inventory);
router.get('/payments', c.payments);

module.exports = router;
