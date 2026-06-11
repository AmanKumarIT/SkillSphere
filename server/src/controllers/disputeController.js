const Dispute = require('../models/Dispute');
const Gig = require('../models/Gig');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { uploadToCloudinary } = require('../services/cloudinaryService');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/disputes
 */
const createDispute = async (req, res, next) => {
  try {
    const { gigId, reason, description } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');
    if (!['In Progress', 'Completed'].includes(gig.status)) {
      throw new ApiError(400, 'Disputes can only be raised on In Progress or Completed gigs.');
    }

    // Check for existing open dispute
    const existing = await Dispute.findOne({ gigId, status: { $ne: 'resolved' } });
    if (existing) {
      throw new ApiError(409, 'An open dispute already exists for this gig.');
    }

    const dispute = await Dispute.create({
      gigId,
      raisedBy: req.user.id,
      reason,
      description,
    });

    // Update gig status to Disputed
    gig.status = 'Disputed';
    await gig.save();

    // Freeze payments
    await Payment.updateMany({ gigId }, { escrowStatus: 'frozen' });

    // Notify the other party
    const io = req.app.get('io');
    const otherParty = gig.clientId.toString() === req.user.id
      ? gig.assignedFreelancer
      : gig.clientId;

    if (otherParty) {
      createNotification(io, {
        userId: otherParty,
        type: 'dispute_opened',
        message: `A dispute has been opened on gig "${gig.title}".`,
        referenceId: dispute._id,
        referenceType: 'Dispute',
      });
    }

    sendResponse(res, 201, true, 'Dispute raised.', { dispute });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/disputes/:id/evidence
 */
const uploadEvidence = async (req, res, next) => {
  try {
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) throw new ApiError(404, 'Dispute not found.');
    if (dispute.status === 'resolved') {
      throw new ApiError(400, 'Cannot add evidence to a resolved dispute.');
    }

    if (!req.files || !req.files.length) {
      throw new ApiError(400, 'No files uploaded.');
    }

    const urls = [];
    for (const file of req.files) {
      const result = await uploadToCloudinary(file.buffer, 'dispute-evidence');
      urls.push(result.url);
    }

    // Determine which side
    const gig = await Gig.findById(dispute.gigId);
    if (gig.clientId.toString() === req.user.id) {
      if (dispute.clientEvidence.length + urls.length > 5) {
        throw new ApiError(400, 'Maximum 5 evidence files allowed.');
      }
      dispute.clientEvidence.push(...urls);
    } else {
      if (dispute.freelancerEvidence.length + urls.length > 5) {
        throw new ApiError(400, 'Maximum 5 evidence files allowed.');
      }
      dispute.freelancerEvidence.push(...urls);
    }

    await dispute.save();
    sendResponse(res, 200, true, 'Evidence uploaded.', { dispute });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/disputes/:id/resolve (admin only)
 */
const resolveDispute = async (req, res, next) => {
  try {
    const { decision, splitPercent, notes } = req.body;
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) throw new ApiError(404, 'Dispute not found.');
    if (dispute.status === 'resolved') {
      throw new ApiError(400, 'Dispute already resolved.');
    }

    dispute.status = 'resolved';
    dispute.resolution = { decision, splitPercent, notes };
    dispute.adminId = req.user.id;
    dispute.resolvedAt = new Date();
    await dispute.save();

    // Execute payment decision
    const payment = await Payment.findOne({ gigId: dispute.gigId });
    const gig = await Gig.findById(dispute.gigId);

    if (payment) {
      if (decision === 'release_to_freelancer') {
        payment.escrowStatus = 'fully_released';
        payment.milestonePayments.forEach((m) => {
          m.status = 'released';
          m.paidAt = new Date();
        });
      } else if (decision === 'refund_to_client') {
        payment.escrowStatus = 'refunded';
        payment.refundAmount = payment.totalAmount;
      } else if (decision === 'split') {
        const freelancerAmount = (payment.totalAmount * (splitPercent || 50)) / 100;
        payment.escrowStatus = 'fully_released';
        payment.refundAmount = payment.totalAmount - freelancerAmount;
      }
      await payment.save();
    }

    // Update gig status
    if (gig) {
      gig.status = 'Cancelled';
      await gig.save();
    }

    // Notify both parties
    const io = req.app.get('io');
    if (gig) {
      [gig.clientId, gig.assignedFreelancer].filter(Boolean).forEach((userId) => {
        createNotification(io, {
          userId,
          type: 'dispute_resolved',
          message: `Dispute on "${gig.title}" has been resolved. Decision: ${decision}.`,
          referenceId: dispute._id,
          referenceType: 'Dispute',
        });
      });
    }

    sendResponse(res, 200, true, 'Dispute resolved.', { dispute });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/disputes/gig/:gigId
 */
const getDisputeByGig = async (req, res, next) => {
  try {
    const dispute = await Dispute.findOne({ gigId: req.params.gigId })
      .populate('raisedBy', 'name email')
      .populate('adminId', 'name email');
    if (!dispute) throw new ApiError(404, 'No dispute found.');
    sendResponse(res, 200, true, 'Dispute fetched.', { dispute });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/disputes (admin)
 */
const listDisputes = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [disputes, total] = await Promise.all([
      Dispute.find(filter)
        .populate('gigId', 'title')
        .populate('raisedBy', 'name email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Dispute.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Disputes fetched.', {
      data: disputes,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createDispute, uploadEvidence, resolveDispute, getDisputeByGig, listDisputes };
