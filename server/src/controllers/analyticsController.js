const Gig = require('../models/Gig');
const Proposal = require('../models/Proposal');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const FreelancerProfile = require('../models/FreelancerProfile');
const sendResponse = require('../utils/sendResponse');
const mongoose = require('mongoose');

/**
 * GET /api/analytics/freelancer
 */
const getFreelancerAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const objectId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Profile views
    const profile = await FreelancerProfile.findOne({ userId });
    const profileViews = profile?.profileViews || 0;

    // Gig applications
    const [totalApplications, acceptedCount, rejectedCount] = await Promise.all([
      Proposal.countDocuments({ freelancerId: userId }),
      Proposal.countDocuments({ freelancerId: userId, status: 'accepted' }),
      Proposal.countDocuments({ freelancerId: userId, status: 'rejected' }),
    ]);
    const rejectionRate = totalApplications > 0
      ? Math.round((rejectedCount / totalApplications) * 100)
      : 0;

    // Earnings
    const [totalEarned, thisMonthEarned, thisYearEarned] = await Promise.all([
      Payment.aggregate([
        { $match: { freelancerId: objectId, escrowStatus: { $in: ['fully_released', 'partially_released'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Payment.aggregate([
        { $match: { freelancerId: objectId, createdAt: { $gte: startOfMonth }, escrowStatus: { $in: ['fully_released', 'partially_released'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Payment.aggregate([
        { $match: { freelancerId: objectId, createdAt: { $gte: startOfYear }, escrowStatus: { $in: ['fully_released', 'partially_released'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    // Monthly revenue chart (last 12 months)
    const monthlyRevenue = await Payment.aggregate([
      { $match: { freelancerId: objectId, escrowStatus: { $in: ['fully_released', 'partially_released'] } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          earnings: { $sum: '$totalAmount' },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]);

    // Average rating
    const ratingStats = await Review.aggregate([
      { $match: { revieweeId: objectId, isFlagged: false } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    sendResponse(res, 200, true, 'Freelancer analytics fetched.', {
      profileViews,
      applications: { total: totalApplications, accepted: acceptedCount, rejectionRate },
      earnings: {
        total: totalEarned[0]?.total || 0,
        thisMonth: thisMonthEarned[0]?.total || 0,
        thisYear: thisYearEarned[0]?.total || 0,
      },
      monthlyRevenue: monthlyRevenue.reverse(),
      rating: {
        average: ratingStats[0]?.avgRating || 0,
        count: ratingStats[0]?.count || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getFreelancerAnalytics };
