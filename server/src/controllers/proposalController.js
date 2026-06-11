const Proposal = require('../models/Proposal');
const Gig = require('../models/Gig');
const FreelancerProfile = require('../models/FreelancerProfile');
const Availability = require('../models/Availability');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/proposals
 */
const submitProposal = async (req, res, next) => {
  try {
    const { gigId, description, bidAmount, estimatedDays } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');
    if (gig.status !== 'Open') throw new ApiError(400, 'This gig is not accepting proposals.');

    // Check bid amount <= 150% of budget max
    if (bidAmount > gig.budgetMax * 1.5) {
      throw new ApiError(400, `Bid amount cannot exceed 150% of budget max (₹${gig.budgetMax * 1.5}).`);
    }

    // Check profile completeness
    const profile = await FreelancerProfile.findOne({ userId: req.user.id });
    if (!profile) throw new ApiError(400, 'Please create your profile before applying.');
    if (profile.completionPercent < 60) {
      throw new ApiError(400, 'Your profile must be at least 60% complete to apply. Current: ' + profile.completionPercent + '%.');
    }
    if (!profile.hourlyRate && !profile.milestoneRate) {
      throw new ApiError(400, 'Please set at least one rate (hourly or milestone) before applying.');
    }

    // Check for existing proposal
    const existing = await Proposal.findOne({ gigId, freelancerId: req.user.id });
    if (existing && existing.status !== 'withdrawn') {
      throw new ApiError(409, 'You have already submitted a proposal for this gig.');
    }

    // If withdrawn, allow resubmit by deleting old
    if (existing && existing.status === 'withdrawn') {
      await Proposal.findByIdAndDelete(existing._id);
    }

    const proposal = await Proposal.create({
      gigId,
      freelancerId: req.user.id,
      description,
      bidAmount,
      estimatedDays,
    });

    // Notify client
    const io = req.app.get('io');
    createNotification(io, {
      userId: gig.clientId,
      type: 'proposal_submitted',
      message: `New proposal received for "${gig.title}".`,
      referenceId: gig._id,
      referenceType: 'Proposal',
    });

    sendResponse(res, 201, true, 'Proposal submitted.', { proposal });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/proposals/gig/:gigId
 */
const getProposalsByGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    // Only the gig's client can see proposals
    if (gig.clientId.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ApiError(403, 'Only the gig owner can view proposals.');
    }

    const proposals = await Proposal.find({ gigId: req.params.gigId })
      .populate('freelancerId', 'name email avatar')
      .sort({ submittedAt: -1 });

    sendResponse(res, 200, true, 'Proposals fetched.', { proposals });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/proposals/my-proposals
 */
const getMyProposals = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { freelancerId: req.user.id };
    if (req.query.status) filter.status = req.query.status;

    const [proposals, total] = await Promise.all([
      Proposal.find(filter)
        .populate({
          path: 'gigId',
          select: 'title budgetMin budgetMax status clientId',
          populate: { path: 'clientId', select: 'name email avatar' }
        })
        .skip(skip)
        .limit(limit)
        .sort({ submittedAt: -1 }),
      Proposal.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'My proposals fetched.', {
      data: proposals,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/proposals/:id/accept
 */
const acceptProposal = async (req, res, next) => {
  try {
    const proposal = await Proposal.findById(req.params.id).populate('gigId');
    if (!proposal) throw new ApiError(404, 'Proposal not found.');

    const gig = proposal.gigId;
    if (gig.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the gig owner can accept proposals.');
    }
    if (proposal.status !== 'pending') {
      throw new ApiError(400, `Cannot accept a proposal with status '${proposal.status}'.`);
    }

    // Accept this proposal
    proposal.status = 'accepted';
    await proposal.save();

    // Move gig to In Progress
    await Gig.findByIdAndUpdate(gig._id, {
      status: 'In Progress',
      assignedFreelancer: proposal.freelancerId,
    });

    // Auto-reject all other pending proposals
    await Proposal.updateMany(
      { gigId: gig._id, _id: { $ne: proposal._id }, status: 'pending' },
      { status: 'rejected' }
    );

    // Auto-create busy slot for freelancer
    const gigDeadline = gig.deadline || new Date(Date.now() + proposal.estimatedDays * 24 * 60 * 60 * 1000);
    await Availability.findOneAndUpdate(
      { freelancerId: proposal.freelancerId },
      {
        $push: {
          slots: {
            startDate: new Date(),
            endDate: gigDeadline,
            status: 'busy',
            gigId: gig._id,
          },
        },
      },
      { upsert: true }
    );

    // Notify freelancer
    const io = req.app.get('io');
    createNotification(io, {
      userId: proposal.freelancerId,
      type: 'proposal_accepted',
      message: `Your proposal for "${gig.title}" has been accepted!`,
      referenceId: gig._id,
      referenceType: 'Proposal',
      sendEmailNotification: true,
      emailData: { gigTitle: gig.title },
    });

    // Notify rejected freelancers
    const rejectedProposals = await Proposal.find({ gigId: gig._id, status: 'rejected' });
    for (const rp of rejectedProposals) {
      createNotification(io, {
        userId: rp.freelancerId,
        type: 'proposal_rejected',
        message: `Your proposal for "${gig.title}" was not accepted.`,
        referenceId: gig._id,
        referenceType: 'Proposal',
        sendEmailNotification: true,
        emailData: { gigTitle: gig.title },
      });
    }

    sendResponse(res, 200, true, 'Proposal accepted. Gig is now In Progress.', { proposal });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/proposals/:id/reject
 */
const rejectProposal = async (req, res, next) => {
  try {
    const proposal = await Proposal.findById(req.params.id).populate('gigId');
    if (!proposal) throw new ApiError(404, 'Proposal not found.');

    if (proposal.gigId.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the gig owner can reject proposals.');
    }
    if (proposal.status !== 'pending') {
      throw new ApiError(400, `Cannot reject a proposal with status '${proposal.status}'.`);
    }

    proposal.status = 'rejected';
    await proposal.save();

    const io = req.app.get('io');
    createNotification(io, {
      userId: proposal.freelancerId,
      type: 'proposal_rejected',
      message: `Your proposal for "${proposal.gigId.title}" was not accepted.`,
      referenceId: proposal.gigId._id,
      referenceType: 'Proposal',
      sendEmailNotification: true,
      emailData: { gigTitle: proposal.gigId.title },
    });

    sendResponse(res, 200, true, 'Proposal rejected.', { proposal });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/proposals/:id/withdraw
 */
const withdrawProposal = async (req, res, next) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) throw new ApiError(404, 'Proposal not found.');

    if (proposal.freelancerId.toString() !== req.user.id) {
      throw new ApiError(403, 'You can only withdraw your own proposals.');
    }
    if (proposal.status !== 'pending') {
      throw new ApiError(400, `Cannot withdraw a proposal with status '${proposal.status}'.`);
    }

    proposal.status = 'withdrawn';
    await proposal.save();

    sendResponse(res, 200, true, 'Proposal withdrawn.', { proposal });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/proposals/:id/counter-offer
 * Client sends a counter-offer to a freelancer
 */
const counterOffer = async (req, res, next) => {
  try {
    const { amount, message } = req.body;
    if (!amount || amount <= 0) throw new ApiError(400, 'Counter-offer amount is required and must be positive.');

    const proposal = await Proposal.findById(req.params.id).populate('gigId');
    if (!proposal) throw new ApiError(404, 'Proposal not found.');

    if (proposal.gigId.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the gig owner can send counter-offers.');
    }
    if (!['pending', 'negotiating'].includes(proposal.status)) {
      throw new ApiError(400, `Cannot negotiate a proposal with status '${proposal.status}'.`);
    }

    proposal.negotiationHistory.push({
      fromRole: 'client',
      amount,
      message: message || '',
      date: new Date(),
    });
    proposal.status = 'negotiating';
    await proposal.save();

    // Notify freelancer
    const io = req.app.get('io');
    createNotification(io, {
      userId: proposal.freelancerId,
      type: 'counter_offer',
      message: `Client sent a counter-offer of ₹${amount} for "${proposal.gigId.title}".`,
      referenceId: proposal.gigId._id,
      referenceType: 'Proposal',
    });

    sendResponse(res, 200, true, 'Counter-offer sent.', { proposal });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/proposals/:id/respond-counter
 * Freelancer responds to a counter-offer (accept or reject)
 */
const respondToCounter = async (req, res, next) => {
  try {
    const { action } = req.body; // 'accept' or 'reject'
    if (!['accept', 'reject'].includes(action)) {
      throw new ApiError(400, "Action must be 'accept' or 'reject'.");
    }

    const proposal = await Proposal.findById(req.params.id).populate('gigId');
    if (!proposal) throw new ApiError(404, 'Proposal not found.');

    if (proposal.freelancerId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the proposal owner can respond to counter-offers.');
    }
    if (proposal.status !== 'negotiating') {
      throw new ApiError(400, 'This proposal is not in negotiation.');
    }

    const lastCounter = proposal.negotiationHistory[proposal.negotiationHistory.length - 1];
    if (!lastCounter || lastCounter.fromRole !== 'client') {
      throw new ApiError(400, 'No pending counter-offer from client.');
    }

    const io = req.app.get('io');

    if (action === 'accept') {
      // Update bid amount to the counter-offer amount
      proposal.bidAmount = lastCounter.amount;
      proposal.status = 'pending'; // Back to pending so client can accept
      proposal.negotiationHistory.push({
        fromRole: 'freelancer',
        amount: lastCounter.amount,
        message: 'Counter-offer accepted',
        date: new Date(),
      });
      await proposal.save();

      createNotification(io, {
        userId: proposal.gigId.clientId,
        type: 'counter_accepted',
        message: `Freelancer accepted your counter-offer of ₹${lastCounter.amount} for "${proposal.gigId.title}".`,
        referenceId: proposal.gigId._id,
        referenceType: 'Proposal',
      });

      sendResponse(res, 200, true, 'Counter-offer accepted. Bid updated.', { proposal });
    } else {
      // Reject counter-offer - revert to pending
      proposal.status = 'pending';
      proposal.negotiationHistory.push({
        fromRole: 'freelancer',
        amount: proposal.bidAmount,
        message: 'Counter-offer declined',
        date: new Date(),
      });
      await proposal.save();

      createNotification(io, {
        userId: proposal.gigId.clientId,
        type: 'counter_rejected',
        message: `Freelancer declined your counter-offer for "${proposal.gigId.title}".`,
        referenceId: proposal.gigId._id,
        referenceType: 'Proposal',
      });

      sendResponse(res, 200, true, 'Counter-offer declined.', { proposal });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitProposal,
  getProposalsByGig,
  getMyProposals,
  acceptProposal,
  rejectProposal,
  withdrawProposal,
  counterOffer,
  respondToCounter,
};
