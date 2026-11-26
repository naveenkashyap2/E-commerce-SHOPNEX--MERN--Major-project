const router = require('express').Router();
const c = require('../controllers/counterController');
const m = require('../validators/master');
const validate = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.get('/my', authorize('SELLER'), c.myCounter);

router.use(authorize('ADMIN'));
router.post('/', m.counter, validate, c.createCounter);
router.get('/', c.listCounters);
router.get('/:id', m.idParam(), validate, c.getCounter);
router.put('/:id', m.idParam(), m.counter, validate, c.updateCounter);
router.patch('/:id/status', m.idParam(), m.statusBody, validate, c.setCounterStatus);

module.exports = router;
