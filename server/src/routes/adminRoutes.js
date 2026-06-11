const router = require('express').Router();
const adminController = require('../controllers/adminController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

// Users
router.get('/users', adminController.listUsers);
router.patch('/users/:id/suspend', adminController.suspendUser);
router.patch('/users/:id/reactivate', adminController.reactivateUser);
router.patch('/users/:id/verify-freelancer', adminController.verifyFreelancer);

// Gigs
router.get('/gigs', adminController.listAllGigs);
router.patch('/gigs/:id/approve', adminController.approveGig);

// Fraud Detection
router.get('/fraud-detection', adminController.getFraudAlerts);

// Payments
router.get('/payments', adminController.listAllPayments);

// Reviews
router.get('/reviews/flagged', adminController.getFlaggedReviews);
router.delete('/reviews/:id', adminController.deleteReview);
router.patch('/reviews/:id/approve', adminController.approveReview);

// Analytics
router.get('/analytics', adminController.getAnalytics);

// Logs
router.get('/logs', adminController.getAdminLogs);

module.exports = router;
