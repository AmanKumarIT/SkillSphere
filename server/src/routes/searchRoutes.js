const router = require('express').Router();
const searchController = require('../controllers/searchController');

router.get('/gigs', searchController.searchGigs);
router.get('/freelancers', searchController.searchFreelancers);
router.get('/trending-skills', searchController.getTrendingSkills);
router.get('/match-scores/:gigId', searchController.getMatchScores);

module.exports = router;
