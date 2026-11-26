const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const config = require('../config/env');
const c = require('../controllers/authController');
const v = require('../validators/auth');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.', errors: [] },
});

router.post('/register', limiter, uploadSingle('profileImage'), v.register, validate, c.register);
router.post('/login', limiter, v.login, validate, c.login);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.patch('/change-password', protect, limiter, v.changePassword, validate, c.changePassword);

module.exports = router;
