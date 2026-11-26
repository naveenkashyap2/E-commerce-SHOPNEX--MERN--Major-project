const router = require('express').Router();
const c = require('../controllers/categoryController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

// public reads (storefront); non-admins only ever see ACTIVE categories
router.get('/', optionalAuth, c.listCategories);
router.get('/:id', optionalAuth, m.idParam(), validate, c.getCategory);

router.post('/', protect, authorize('ADMIN'), uploadSingle('image'), m.category, validate, c.createCategory);
router.put('/:id', protect, authorize('ADMIN'), m.idParam(), uploadSingle('image'), m.category, validate, c.updateCategory);
router.patch('/:id/status', protect, authorize('ADMIN'), m.idParam(), m.statusBody, validate, c.setCategoryStatus);
router.delete('/:id', protect, authorize('ADMIN'), m.idParam(), validate, c.deleteCategory);

module.exports = router;
