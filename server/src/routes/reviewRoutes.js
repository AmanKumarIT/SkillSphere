const router = require('express').Router();
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');

router.post(
  '/',
  authenticate,
  [
    body('gigId').notEmpty().withMessage('Gig ID is required'),
    body('revieweeId').notEmpty().withMessage('Reviewee ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
    body('text').optional().isLength({ max: 500 }).withMessage('Review text must be under 500 characters'),
  ],
  validate,
  reviewController.createReview
);

router.get('/user/:userId', reviewController.getReviewsByUser);
router.get('/reputation/:userId', reviewController.getReputationScore);
router.get('/gig/:gigId', reviewController.getReviewsByGig);
router.get('/analytics', authenticate, reviewController.getReviewAnalytics);

module.exports = router;
