const router = require('express').Router();
const progressController = require('../controllers/progressController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const upload = require('../middleware/upload');

router.use(authenticate);

router.get('/gig/:gigId', progressController.getProgressByGig);
router.post('/', progressController.initProgress);
router.patch('/:id', upload.single('file'), progressController.updateProgress);
router.patch('/:id/submit', authorize('freelancer'), progressController.submitMilestone);
router.patch('/:id/approve', authorize('client'), progressController.approveMilestone);
router.patch('/:id/reject', authorize('client'), progressController.rejectMilestone);

module.exports = router;
