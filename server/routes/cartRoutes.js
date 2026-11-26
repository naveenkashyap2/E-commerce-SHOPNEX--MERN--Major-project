const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('CUSTOMER'));
router.get('/', c.getCart);
router.put('/', c.saveCart);

module.exports = router;
