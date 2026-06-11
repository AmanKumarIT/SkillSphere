const MilestoneProgress = require('../models/MilestoneProgress');
const Gig = require('../models/Gig');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { uploadToCloudinary } = require('../services/cloudinaryService');
const { createNotification } = require('../services/notificationService');

/**
 * GET /api/progress/gig/:gigId
 */
const getProgressByGig = async (req, res, next) => {
  try {
    const progress = await MilestoneProgress.find({ gigId: req.params.gigId }).sort({ createdAt: 1 });
    sendResponse(res, 200, true, 'Progress fetched.', { progress });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/progress — Initialize milestone progress for a gig
 */
const initProgress = async (req, res, next) => {
  try {
    const { gigId } = req.body;
    const gig = await Gig.findById(gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    const existing = await MilestoneProgress.findOne({ gigId });
    if (existing) throw new ApiError(409, 'Progress already initialized for this gig.');

    const progressDocs = gig.milestones.map((m) => ({
      gigId: gig._id,
      milestoneId: m._id,
      completionPercent: 0,
      status: 'Pending',
    }));

    const progress = await MilestoneProgress.insertMany(progressDocs);
    sendResponse(res, 201, true, 'Progress initialized.', { progress });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/progress/:id — Update completion %
 */
const updateProgress = async (req, res, next) => {
  try {
    const { completionPercent, logText } = req.body;
    const progress = await MilestoneProgress.findById(req.params.id);
    if (!progress) throw new ApiError(404, 'Progress not found.');

    if (['Approved', 'Submitted'].includes(progress.status)) {
      throw new ApiError(400, `Cannot update a milestone with status '${progress.status}'.`);
    }

    if (completionPercent !== undefined) {
      progress.completionPercent = completionPercent;
    }
    if (completionPercent > 0 && progress.status === 'Pending') {
      progress.status = 'In Progress';
    }

    // Add log entry
    let fileUrl = null;
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'progress-logs');
      fileUrl = result.url;
    }

    if (logText || fileUrl) {
      progress.logs.push({ text: logText || '', fileUrl, addedAt: new Date() });
    }

    await progress.save();
    sendResponse(res, 200, true, 'Progress updated.', { progress });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/progress/:id/submit — Submit milestone for approval
 */
const submitMilestone = async (req, res, next) => {
  try {
    const progress = await MilestoneProgress.findById(req.params.id);
    if (!progress) throw new ApiError(404, 'Progress not found.');
    if (progress.completionPercent < 100) {
      throw new ApiError(400, 'Completion must be 100% before submitting.');
    }

    progress.status = 'Submitted';
    progress.submittedAt = new Date();
    await progress.save();

    // Notify client
    const gig = await Gig.findById(progress.gigId);
    const io = req.app.get('io');
    if (gig) {
      createNotification(io, {
        userId: gig.clientId,
        type: 'gig_status_changed',
        message: `A milestone has been submitted for review on "${gig.title}".`,
        referenceId: progress._id,
        referenceType: 'Milestone',
      });
    }

    sendResponse(res, 200, true, 'Milestone submitted for approval.', { progress });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/progress/:id/approve
 */
const approveMilestone = async (req, res, next) => {
  try {
    const progress = await MilestoneProgress.findById(req.params.id);
    if (!progress) throw new ApiError(404, 'Progress not found.');
    if (progress.status !== 'Submitted') {
      throw new ApiError(400, 'Only submitted milestones can be approved.');
    }

    progress.status = 'Approved';
    progress.approvedAt = new Date();
    await progress.save();

    // Update gig milestone status
    const gig = await Gig.findById(progress.gigId);
    if (gig) {
      const milestone = gig.milestones.id(progress.milestoneId);
      if (milestone) {
        milestone.status = 'Approved';
        await gig.save();
      }

      // Check if all milestones approved => complete gig
      const allProgress = await MilestoneProgress.find({ gigId: progress.gigId });
      const allApproved = allProgress.every((p) => p.status === 'Approved');
      if (allApproved) {
        gig.status = 'Completed';
        await gig.save();
      }

      const io = req.app.get('io');
      createNotification(io, {
        userId: gig.assignedFreelancer,
        type: 'milestone_approved',
        message: `Milestone approved for "${gig.title}".`,
        referenceId: progress._id,
        referenceType: 'Milestone',
      });
    }

    sendResponse(res, 200, true, 'Milestone approved.', { progress });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/progress/:id/reject
 */
const rejectMilestone = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const progress = await MilestoneProgress.findById(req.params.id);
    if (!progress) throw new ApiError(404, 'Progress not found.');
    if (progress.status !== 'Submitted') {
      throw new ApiError(400, 'Only submitted milestones can be rejected.');
    }

    progress.status = 'In Progress';
    progress.rejectedReason = reason || 'No reason provided.';
    await progress.save();

    const gig = await Gig.findById(progress.gigId);
    const io = req.app.get('io');
    if (gig) {
      createNotification(io, {
        userId: gig.assignedFreelancer,
        type: 'gig_status_changed',
        message: `Milestone rejected for "${gig.title}". Reason: ${progress.rejectedReason}`,
        referenceId: progress._id,
        referenceType: 'Milestone',
      });
    }

    sendResponse(res, 200, true, 'Milestone rejected. Freelancer must resubmit.', { progress });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProgressByGig, initProgress, updateProgress, submitMilestone, approveMilestone, rejectMilestone };
