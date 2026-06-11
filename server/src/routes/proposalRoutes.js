const router = require('express').Router();
const { body } = require('express-validator');
const proposalController = require('../controllers/proposalController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

// Protected: submit proposal (freelancer only)
router.post(
  '/',
  authenticate,
  authorize('freelancer'),
  [
    body('gigId').notEmpty().withMessage('Gig ID is required'),
    body('description')
      .trim()
      .isLength({ min: 100, max: 2000 })
      .withMessage('Description must be 100-2000 characters'),
    body('bidAmount').isFloat({ min: 0 }).withMessage('Bid amount must be a positive number'),
    body('estimatedDays').isInt({ min: 1 }).withMessage('Estimated days must be at least 1'),
  ],
  validate,
  proposalController.submitProposal
);

// Protected: get proposals for a gig (client only)
router.get('/gig/:gigId', authenticate, authorize('client'), proposalController.getProposalsByGig);

// Protected: get my proposals (freelancer)
router.get('/my-proposals', authenticate, authorize('freelancer'), proposalController.getMyProposals);

// Protected: accept proposal (client only)
router.patch('/:id/accept', authenticate, authorize('client'), proposalController.acceptProposal);

// Protected: reject proposal (client only)
router.patch('/:id/reject', authenticate, authorize('client'), proposalController.rejectProposal);

// Protected: withdraw proposal (freelancer only)
router.patch('/:id/withdraw', authenticate, authorize('freelancer'), proposalController.withdrawProposal);

// Protected: counter-offer (client only)
router.patch('/:id/counter-offer', authenticate, authorize('client'), proposalController.counterOffer);

// Protected: respond to counter-offer (freelancer only)
router.patch('/:id/respond-counter', authenticate, authorize('freelancer'), proposalController.respondToCounter);

module.exports = router;
