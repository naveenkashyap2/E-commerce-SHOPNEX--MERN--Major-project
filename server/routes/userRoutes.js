const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/userController');
const a = require('../validators/auth');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

router.use(protect);

// own profile (all roles)
router.patch('/me', uploadSingle('profileImage'), a.updateProfile, validate, c.updateMe);

// customer delivery addresses
router.get('/me/addresses', authorize('CUSTOMER'), c.listAddresses);
router.post('/me/addresses', authorize('CUSTOMER'), a.address, validate, c.createAddress);
router.put('/me/addresses/:id', authorize('CUSTOMER'), m.idParam(), a.address, validate, c.updateAddress);
router.delete('/me/addresses/:id', authorize('CUSTOMER'), m.idParam(), validate, c.deleteAddress);

// admin: staff management
router.get('/', authorize('ADMIN'), c.listUsers);
router.post('/', authorize('ADMIN'), a.createUser, body('assignedCounter').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid counter'), validate, c.createUser);
router.get('/:id', authorize('ADMIN'), m.idParam(), validate, c.getUser);
router.put(
  '/:id',
  authorize('ADMIN'),
  m.idParam(),
  a.updateProfile,
  body('newPassword').optional({ values: 'falsy' }).custom(a.strongPassword),
  body('assignedCounter').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid counter'),
  validate,
  c.updateUser
);
router.patch('/:id/status', authorize('ADMIN'), m.idParam(), m.statusBody, validate, c.setUserStatus);

module.exports = router;
