const router = require('express').Router();
const analyticsController = require('../controllers/analyticsController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

router.get('/freelancer', authenticate, authorize('freelancer'), analyticsController.getFreelancerAnalytics);

module.exports = router;
