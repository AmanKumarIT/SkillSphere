const router = require('express').Router();
const { body } = require('express-validator');
const gigController = require('../controllers/gigController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

// Public: list gigs
router.get('/', gigController.listGigs);

// Protected: get my gigs (must be before /:id)
router.get('/my-gigs', authenticate, gigController.getMyGigs);

// Public: get single gig
router.get('/:id', gigController.getGig);

// Protected: create gig (client only)
router.post(
  '/',
  authenticate,
  authorize('client'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('requiredSkills').isArray({ min: 1 }).withMessage('At least one skill is required'),
    body('budgetMin').isFloat({ min: 0 }).withMessage('Budget min must be a positive number'),
    body('budgetMax').isFloat({ min: 0 }).withMessage('Budget max must be a positive number'),
    body('projectType').isIn(['fixed', 'hourly']).withMessage('Project type must be fixed or hourly'),
  ],
  validate,
  gigController.createGig
);

// Protected: update gig (client only)
router.patch('/:id', authenticate, authorize('client'), gigController.updateGig);

// Protected: delete gig
router.delete('/:id', authenticate, authorize('client', 'admin'), gigController.deleteGig);

// Protected: update gig status
router.patch(
  '/:id/status',
  authenticate,
  authorize('client', 'admin'),
  [body('status').notEmpty().withMessage('Status is required')],
  validate,
  gigController.updateGigStatus
);

// Protected: upload attachment
router.post(
  '/:id/attachments',
  authenticate,
  authorize('client'),
  upload.single('file'),
  gigController.uploadAttachment
);

module.exports = router;
