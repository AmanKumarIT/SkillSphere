const router = require('express').Router();
const { body } = require('express-validator');
const disputeController = require('../controllers/disputeController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

router.use(authenticate);

router.post(
  '/',
  [
    body('gigId').notEmpty().withMessage('Gig ID is required'),
    body('reason').isIn(['Non-delivery', 'Poor quality', 'Payment issue', 'Other']).withMessage('Invalid reason'),
    body('description').trim().notEmpty().withMessage('Description is required'),
  ],
  validate,
  disputeController.createDispute
);

router.post('/:id/evidence', upload.array('files', 5), disputeController.uploadEvidence);
router.patch('/:id/resolve', authorize('admin'), disputeController.resolveDispute);
router.get('/gig/:gigId', disputeController.getDisputeByGig);
router.get('/', authorize('admin'), disputeController.listDisputes);

module.exports = router;
