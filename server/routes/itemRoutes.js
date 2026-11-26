const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/itemController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadMultiple } = require('../middleware/uploadMiddleware');

router.get('/', optionalAuth, c.listItems);
router.get('/facets', c.facets);
router.get('/trending', c.trending);
router.get('/:id', optionalAuth, m.idParam(), validate, c.getItem);

router.post('/', protect, authorize('ADMIN'), uploadMultiple('images', 5), m.item(false), validate, c.createItem);
router.put('/:id', protect, authorize('ADMIN'), m.idParam(), uploadMultiple('images', 5), m.item(true), validate, c.updateItem);
router.patch('/:id/status', protect, authorize('ADMIN'), m.idParam(), body('status').isIn(['ACTIVE', 'INACTIVE']).withMessage('Status must be ACTIVE or INACTIVE'), validate, c.setItemStatus);
router.delete('/:id', protect, authorize('ADMIN'), m.idParam(), validate, c.deleteItem);

module.exports = router;
