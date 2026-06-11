const Gig = require('../models/Gig');
const FreelancerProfile = require('../models/FreelancerProfile');
const TrendingSkill = require('../models/TrendingSkill');
const MatchScore = require('../models/MatchScore');
const sendResponse = require('../utils/sendResponse');

/**
 * GET /api/search/gigs
 */
const searchGigs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { status: 'Open' };

    // Text search
    if (req.query.q) {
      filter.$text = { $search: req.query.q };
    }

    // Skill filter
    if (req.query.skills) {
      const skills = req.query.skills.split(',').map((s) => s.trim());
      filter.requiredSkills = { $in: skills };
    }

    // Budget range
    if (req.query.budgetMin) filter.budgetMin = { $gte: parseFloat(req.query.budgetMin) };
    if (req.query.budgetMax) filter.budgetMax = { $lte: parseFloat(req.query.budgetMax) };

    // Project type
    if (req.query.projectType) filter.projectType = req.query.projectType;

    // Location
    if (req.query.city) filter['location.city'] = { $regex: req.query.city, $options: 'i' };

    // Deadline range
    if (req.query.deadlineBefore) filter.deadline = { ...(filter.deadline || {}), $lte: new Date(req.query.deadlineBefore) };
    if (req.query.deadlineAfter) filter.deadline = { ...(filter.deadline || {}), $gte: new Date(req.query.deadlineAfter) };

    // Sort
    let sortObj = {};
    if (req.query.q) sortObj = { score: { $meta: 'textScore' } };
    else if (req.query.sort === 'newest') sortObj = { createdAt: -1 };
    else if (req.query.sort === 'budget_asc') sortObj = { budgetMax: 1 };
    else if (req.query.sort === 'budget_desc') sortObj = { budgetMax: -1 };
    else sortObj = { createdAt: -1 };

    let query = Gig.find(filter).populate('clientId', 'name email avatar');
    if (req.query.q) {
      query = query.select({ score: { $meta: 'textScore' } });
    }

    const [gigs, total] = await Promise.all([
      query.skip(skip).limit(limit).sort(sortObj),
      Gig.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Search results.', {
      data: gigs, total, page, pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/search/freelancers
 */
const searchFreelancers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};

    // Skills filter
    if (req.query.skills) {
      const skills = req.query.skills.split(',').map((s) => s.trim());
      filter['skills.name'] = { $in: skills.map((s) => new RegExp(s, 'i')) };
    }

    // Location
    if (req.query.city) filter['location.city'] = { $regex: req.query.city, $options: 'i' };

    // Price range (hourly rate)
    if (req.query.minRate) filter.hourlyRate = { $gte: parseFloat(req.query.minRate) };
    if (req.query.maxRate) filter.hourlyRate = { ...(filter.hourlyRate || {}), $lte: parseFloat(req.query.maxRate) };

    // Rating filter (minimum reputation score)
    if (req.query.minRating) {
      filter.reputationScore = { $gte: parseFloat(req.query.minRating) };
    }

    // Experience level filter (Beginner, Intermediate, Expert)
    if (req.query.experienceLevel) {
      filter['skills.level'] = req.query.experienceLevel;
    }

    // Verified filter
    if (req.query.verified === 'true') {
      filter.isVerified = true;
    }

    // Text search in bio
    if (req.query.q) {
      filter.$or = [
        { bio: { $regex: req.query.q, $options: 'i' } },
        { 'skills.name': { $regex: req.query.q, $options: 'i' } },
      ];
    }

    // Sort
    let sortObj = { createdAt: -1 };
    if (req.query.sort === 'rate_asc') sortObj = { hourlyRate: 1 };
    if (req.query.sort === 'rate_desc') sortObj = { hourlyRate: -1 };
    if (req.query.sort === 'rating_desc') sortObj = { reputationScore: -1 };
    if (req.query.sort === 'rating_asc') sortObj = { reputationScore: 1 };

    const [profiles, total] = await Promise.all([
      FreelancerProfile.find(filter)
        .populate('userId', 'name email avatar')
        .skip(skip)
        .limit(limit)
        .sort(sortObj),
      FreelancerProfile.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Freelancer search results.', {
      data: profiles, total, page, pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/search/trending-skills
 */
const getTrendingSkills = async (req, res, next) => {
  try {
    const skills = await TrendingSkill.find().sort({ count: -1 }).limit(20);
    sendResponse(res, 200, true, 'Trending skills fetched.', { skills });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/search/match-scores/:gigId
 */
const getMatchScores = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const scores = await MatchScore.find({ gigId: req.params.gigId })
      .populate('freelancerId', 'name email avatar')
      .sort({ totalScore: -1 })
      .limit(limit);
    sendResponse(res, 200, true, 'Match scores fetched.', { scores });
  } catch (error) {
    next(error);
  }
};

module.exports = { searchGigs, searchFreelancers, getTrendingSkills, getMatchScores };
