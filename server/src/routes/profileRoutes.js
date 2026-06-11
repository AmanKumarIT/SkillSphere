const router = require('express').Router();
const { body } = require('express-validator');
const profileController = require('../controllers/profileController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

// Public: list freelancer profiles
router.get('/', profileController.listProfiles);

// Public: get profile by user ID
router.get('/user/:userId', profileController.getProfileByUserId);

// Protected: get own profile
router.get('/me', authenticate, authorize('freelancer'), profileController.getMyProfile);

// Protected: create profile
router.post(
  '/',
  authenticate,
  authorize('freelancer'),
  [
    body('skills').isArray({ min: 1 }).withMessage('At least one skill is required'),
    body('bio').optional().isLength({ max: 1000 }).withMessage('Bio must be under 1000 characters'),
  ],
  validate,
  profileController.createProfile
);

// Protected: update profile
router.patch('/me', authenticate, authorize('freelancer'), profileController.updateProfile);

// Protected: upload resume
router.post(
  '/resume',
  authenticate,
  authorize('freelancer'),
  upload.single('resume'),
  profileController.uploadResume
);

// Protected: add portfolio item
router.post(
  '/portfolio',
  authenticate,
  authorize('freelancer'),
  upload.single('image'),
  profileController.addPortfolioItem
);

// Protected: remove portfolio item
router.delete(
  '/portfolio/:itemId',
  authenticate,
  authorize('freelancer'),
  profileController.removePortfolioItem
);

// Protected: upload avatar
router.post(
  '/avatar',
  authenticate,
  upload.single('avatar'),
  profileController.uploadAvatar
);

module.exports = router;
