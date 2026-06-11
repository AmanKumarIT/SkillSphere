const router = require('express').Router();
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

// Webhook (no auth — Razorpay calls this directly)
router.post('/webhook', paymentController.webhookHandler);

// Protected routes
router.post(
  '/create-order',
  authenticate,
  authorize('client'),
  [body('gigId').notEmpty().withMessage('Gig ID is required')],
  validate,
  paymentController.createOrder
);

router.post(
  '/verify',
  authenticate,
  [
    body('razorpayOrderId').notEmpty().withMessage('Order ID is required'),
    body('razorpayPaymentId').notEmpty().withMessage('Payment ID is required'),
    body('razorpaySignature').notEmpty().withMessage('Signature is required'),
  ],
  validate,
  paymentController.verifyPayment
);

router.post(
  '/:paymentId/release-milestone',
  authenticate,
  authorize('client'),
  [body('milestoneId').notEmpty().withMessage('Milestone ID is required')],
  validate,
  paymentController.releaseMilestone
);

router.get('/my-transactions', authenticate, paymentController.getMyTransactions);
router.get('/gig/:gigId', authenticate, paymentController.getPaymentByGig);

module.exports = router;
