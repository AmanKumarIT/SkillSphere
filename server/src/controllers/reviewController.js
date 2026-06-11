const Review = require('../models/Review');
const Gig = require('../models/Gig');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/reviews
 */
const createReview = async (req, res, next) => {
  try {
    const { gigId, revieweeId, rating, text, skillTags } = req.body;

    let gigTitle = 'General Review';
    if (gigId) {
      const gig = await Gig.findById(gigId);
      if (!gig) throw new ApiError(404, 'Gig not found.');
      if (gig.status !== 'Completed') {
        throw new ApiError(400, 'Gig-specific reviews can only be submitted after gig completion.');
      }

      // Check reviewer is part of this gig
      const isClient = gig.clientId.toString() === req.user.id;
      const isFreelancer = gig.assignedFreelancer?.toString() === req.user.id;
      if (!isClient && !isFreelancer) {
        throw new ApiError(403, 'You are not part of this gig.');
      }
      gigTitle = gig.title;
    }

    // Check if already reviewed (for this specific gig, or a general review if gigId is null)
    const existing = await Review.findOne({ gigId: gigId || null, reviewerId: req.user.id, revieweeId });
    if (existing) {
      throw new ApiError(409, 'You have already reviewed this freelancer for this context.');
    }

    // Fraud detection
    let isFlagged = false;
    let flagReason = '';

    const reviewer = await User.findById(req.user.id);

    // Flag 1: Account age < 7 days
    const accountAge = (Date.now() - new Date(reviewer.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    if (accountAge < 7) {
      isFlagged = true;
      flagReason = 'Reviewer account is less than 7 days old.';
    }

    // Flag 2: More than 3 reviews in 24 hours
    const recentReviews = await Review.countDocuments({
      reviewerId: req.user.id,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (recentReviews >= 3) {
      isFlagged = true;
      flagReason = 'Reviewer submitted more than 3 reviews in 24 hours.';
    }

    const review = await Review.create({
      gigId: gigId || null,
      reviewerId: req.user.id,
      revieweeId,
      rating,
      text,
      skillTags: skillTags || [],
      isVerified: true,
      isFlagged,
      flagReason,
      publishedAt: isFlagged ? null : new Date(),
    });

    // Notify reviewee
    const io = req.app.get('io');
    createNotification(io, {
      userId: revieweeId,
      type: 'review_added',
      message: `You received a new ${rating}-star review for "${gigTitle}".`,
      referenceId: review._id,
      referenceType: 'Review',
      sendEmailNotification: true,
      emailData: { gigTitle },
    });

    if (!isFlagged) {
      // Recalculate reputation if not flagged
      await recalculateReputation(revieweeId);
    }

    sendResponse(res, 201, true, isFlagged ? 'Review submitted but flagged for admin review.' : 'Review submitted.', { review });
  } catch (error) {
    next(error);
  }
};

/**
 * Recalculate and update the FreelancerProfile's reputationScore
 * Formula: (avgRating * 0.4) + (verifiedWeight * 0.3) + (recencyWeight * 0.2) + (countWeight * 0.1)
 */
const recalculateReputation = async (userId) => {
  const FreelancerProfile = require('../models/FreelancerProfile');
  
  const reviews = await Review.find({ revieweeId: userId, isFlagged: false });
  if (reviews.length === 0) return;

  const totalReviews = reviews.length;
  const averageRating = reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
  
  // verifiedWeight based on proportion of verified reviews
  const verifiedReviews = reviews.filter(r => r.isVerified).length;
  const verifiedWeight = (verifiedReviews / totalReviews) * 5; 

  // recencyWeight: Higher score if reviews are recent (e.g. within 6 months)
  const sixMonthsAgo = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);
  const recentReviews = reviews.filter(r => r.createdAt >= sixMonthsAgo).length;
  const recencyWeight = (recentReviews / totalReviews) * 5;

  // countWeight: logarithmic scale up to 50 reviews = max score of 5
  const countWeight = Math.min((Math.log10(totalReviews + 1) / Math.log10(50)) * 5, 5);

  const reputationScore = (averageRating * 0.4) + (verifiedWeight * 0.3) + (recencyWeight * 0.2) + (countWeight * 0.1);
  const finalScore = Math.min(Math.round(reputationScore * 10) / 10, 5); // cap at 5.0

  await FreelancerProfile.findOneAndUpdate(
    { userId },
    { reputationScore: finalScore, totalReviews, averageRating: Math.round(averageRating * 10) / 10 }
  );
};

/**
 * GET /api/reviews/reputation/:userId
 */
const getReputationScore = async (req, res, next) => {
  try {
    const FreelancerProfile = require('../models/FreelancerProfile');
    const profile = await FreelancerProfile.findOne({ userId: req.params.userId });
    if (!profile) throw new ApiError(404, 'Profile not found.');

    // Get score breakdown
    const reviews = await Review.find({ revieweeId: req.params.userId, isFlagged: false });
    const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => ratingBreakdown[r.rating]++);
    
    const verifiedCount = reviews.filter(r => r.isVerified).length;

    sendResponse(res, 200, true, 'Reputation fetched.', {
      reputationScore: profile.reputationScore,
      totalReviews: profile.totalReviews,
      averageRating: profile.averageRating,
      ratingBreakdown,
      verifiedCount,
      isVerified: profile.isVerified
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews/user/:userId
 */
const getReviewsByUser = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {
      revieweeId: req.params.userId,
      isFlagged: false,
      publishedAt: { $ne: null },
    };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('reviewerId', 'name avatar')
        .populate('gigId', 'title')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Review.countDocuments(filter),
    ]);

    // Compute weighted average (last 6 months 2x weight)
    const sixMonthsAgo = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);
    let weightedSum = 0;
    let weightTotal = 0;

    reviews.forEach((r) => {
      const weight = r.createdAt >= sixMonthsAgo ? 2 : 1;
      weightedSum += r.rating * weight;
      weightTotal += weight;
    });

    const weightedAverage = weightTotal > 0 ? Math.round((weightedSum / weightTotal) * 10) / 10 : 0;
    const displayScore = total >= 3 ? weightedAverage : 'New';

    sendResponse(res, 200, true, 'Reviews fetched.', {
      data: reviews,
      total,
      page,
      pages: Math.ceil(total / limit),
      weightedAverage,
      displayScore,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews/gig/:gigId
 */
const getReviewsByGig = async (req, res, next) => {
  try {
    const reviews = await Review.find({
      gigId: req.params.gigId,
      isFlagged: false,
    })
      .populate('reviewerId', 'name avatar')
      .populate('revieweeId', 'name avatar')
      .sort({ createdAt: -1 });

    sendResponse(res, 200, true, 'Reviews fetched.', { reviews });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews/analytics
 */
const getReviewAnalytics = async (req, res, next) => {
  try {
    // Rating by skill tag
    const bySkillTag = await Review.aggregate([
      { $match: { revieweeId: require('mongoose').Types.ObjectId.createFromHexString(req.user.id) } },
      { $unwind: '$skillTags' },
      {
        $group: {
          _id: '$skillTags',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Rating over time (last 12 months)
    const ratingOverTime = await Review.aggregate([
      { $match: { revieweeId: require('mongoose').Types.ObjectId.createFromHexString(req.user.id) } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]);

    sendResponse(res, 200, true, 'Review analytics fetched.', {
      bySkillTag,
      ratingOverTime,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getReviewsByUser, getReviewsByGig, getReviewAnalytics, getReputationScore };
