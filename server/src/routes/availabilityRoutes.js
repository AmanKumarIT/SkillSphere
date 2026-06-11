const router = require('express').Router();
const availabilityController = require('../controllers/availabilityController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// Protected: get own availability
router.get('/me', authenticate, availabilityController.getMyAvailability);

// Public: get availability
router.get('/:freelancerId', availabilityController.getAvailability);
router.get('/status/:freelancerId', availabilityController.getStatus);

// Protected: manage slots
router.post('/slots', authenticate, authorize('freelancer'), availabilityController.addSlot);
router.delete('/slots/:slotId', authenticate, authorize('freelancer'), availabilityController.removeSlot);

module.exports = router;
