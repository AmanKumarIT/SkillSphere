const User = require('../models/User');
const Gig = require('../models/Gig');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const AdminLog = require('../models/AdminLog');
const FreelancerProfile = require('../models/FreelancerProfile');
const Dispute = require('../models/Dispute');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');

// Helper: log admin action
const logAction = async (adminId, action, targetId, targetType, details) => {
  await AdminLog.create({ adminId, action, targetId, targetType, details });
};

/** GET /api/admin/users */
const listUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isVerified !== undefined) filter.isVerified = req.query.isVerified === 'true';

    const [users, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);
    sendResponse(res, 200, true, 'Users fetched.', { data: users, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

/** PATCH /api/admin/users/:id/suspend */
const suspendUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isVerified: false }, { new: true });
    if (!user) throw new ApiError(404, 'User not found.');
    await logAction(req.user.id, 'suspend_user', user._id, 'User', `Suspended user ${user.email}`);
    sendResponse(res, 200, true, 'User suspended.', { user });
  } catch (error) { next(error); }
};

/** PATCH /api/admin/users/:id/reactivate */
const reactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isVerified: true }, { new: true });
    if (!user) throw new ApiError(404, 'User not found.');
    await logAction(req.user.id, 'reactivate_user', user._id, 'User', `Reactivated user ${user.email}`);
    sendResponse(res, 200, true, 'User reactivated.', { user });
  } catch (error) { next(error); }
};

/** PATCH /api/admin/users/:id/verify-freelancer */
const verifyFreelancer = async (req, res, next) => {
  try {
    const profile = await FreelancerProfile.findOneAndUpdate(
      { userId: req.params.id },
      { isVerified: true },
      { new: true }
    );
    if (!profile) throw new ApiError(404, 'Freelancer profile not found.');
    await logAction(req.user.id, 'verify_freelancer', req.params.id, 'User', 'Verified freelancer badge');
    sendResponse(res, 200, true, 'Freelancer verified.', { profile });
  } catch (error) { next(error); }
};

/** GET /api/admin/gigs */
const listAllGigs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [gigs, total] = await Promise.all([
      Gig.find(filter).populate('clientId', 'name email').skip(skip).limit(limit).sort({ createdAt: -1 }),
      Gig.countDocuments(filter),
    ]);
    sendResponse(res, 200, true, 'Gigs fetched.', { data: gigs, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

/** GET /api/admin/payments */
const listAllPayments = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      Payment.find()
        .populate('gigId', 'title').populate('clientId', 'name email').populate('freelancerId', 'name email')
        .skip(skip).limit(limit).sort({ createdAt: -1 }),
      Payment.countDocuments(),
    ]);
    sendResponse(res, 200, true, 'Payments fetched.', { data: payments, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

/** GET /api/admin/reviews/flagged */
const getFlaggedReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ isFlagged: true })
      .populate('reviewerId', 'name email').populate('revieweeId', 'name email').populate('gigId', 'title');
    sendResponse(res, 200, true, 'Flagged reviews fetched.', { reviews });
  } catch (error) { next(error); }
};

/** DELETE /api/admin/reviews/:id */
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) throw new ApiError(404, 'Review not found.');
    await logAction(req.user.id, 'delete_review', review._id, 'Review', `Deleted review from gig ${review.gigId}`);
    sendResponse(res, 200, true, 'Review deleted.');
  } catch (error) { next(error); }
};

/** PATCH /api/admin/reviews/:id/approve */
const approveReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isFlagged: false, publishedAt: new Date() },
      { new: true }
    );
    if (!review) throw new ApiError(404, 'Review not found.');
    await logAction(req.user.id, 'approve_review', review._id, 'Review', 'Approved flagged review');
    sendResponse(res, 200, true, 'Review approved.', { review });
  } catch (error) { next(error); }
};

/** GET /api/admin/analytics */
const getAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalGigs,
      totalPayments,
      activeFreelancers,
      completedGigs,
      totalNonDraftGigs,
      platformRevenue,
      topCategories,
    ] = await Promise.all([
      User.countDocuments(),
      Gig.countDocuments(),
      Payment.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Gig.distinct('assignedFreelancer', { status: 'Completed', updatedAt: { $gte: thirtyDaysAgo } }),
      Gig.countDocuments({ status: 'Completed' }),
      Gig.countDocuments({ status: { $ne: 'Draft' } }),
      Payment.aggregate([
        { $match: { escrowStatus: { $in: ['fully_released', 'partially_released'] } } },
        { $group: { _id: { $month: '$createdAt' }, revenue: { $sum: '$totalAmount' } } },
        { $sort: { _id: 1 } },
      ]),
      Gig.aggregate([
        { $unwind: '$requiredSkills' },
        { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const jobSuccessRate = totalNonDraftGigs > 0
      ? Math.round((completedGigs / totalNonDraftGigs) * 100)
      : 0;

    sendResponse(res, 200, true, 'Analytics fetched.', {
      totalUsers,
      totalGigs,
      totalRevenue: totalPayments[0]?.total || 0,
      activeFreelancers: activeFreelancers.length,
      jobSuccessRate,
      platformRevenue,
      topCategories,
    });
  } catch (error) { next(error); }
};

/** PATCH /api/admin/gigs/:id/approve */
const approveGig = async (req, res, next) => {
  try {
    const gig = await Gig.findByIdAndUpdate(req.params.id, { status: 'Open' }, { new: true });
    if (!gig) throw new ApiError(404, 'Gig not found.');
    await logAction(req.user.id, 'approve_gig', gig._id, 'Gig', `Approved gig ${gig.title}`);
    sendResponse(res, 200, true, 'Gig approved.', { gig });
  } catch (error) { next(error); }
};

/** GET /api/admin/fraud-detection */
const getFraudAlerts = async (req, res, next) => {
  try {
    const [flaggedReviews, openDisputes] = await Promise.all([
      Review.find({ isFlagged: true }).populate('reviewerId revieweeId gigId'),
      Dispute.find({ status: 'Open' }).populate('gigId clientId freelancerId')
    ]);
    sendResponse(res, 200, true, 'Fraud alerts fetched.', { flaggedReviews, openDisputes });
  } catch (error) { next(error); }
};

/** GET /api/admin/logs */
const getAdminLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AdminLog.find().populate('adminId', 'name email').skip(skip).limit(limit).sort({ timestamp: -1 }),
      AdminLog.countDocuments(),
    ]);
    sendResponse(res, 200, true, 'Admin logs fetched.', { data: logs, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

module.exports = {
  listUsers, suspendUser, reactivateUser, verifyFreelancer,
  listAllGigs, listAllPayments, getFlaggedReviews, deleteReview, approveReview,
  getAnalytics, getAdminLogs, approveGig, getFraudAlerts,
};
