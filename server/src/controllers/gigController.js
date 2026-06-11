const Gig = require('../models/Gig');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { uploadToCloudinary } = require('../services/cloudinaryService');
const { computeMatchScores } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/gigs
 */
const createGig = async (req, res, next) => {
  try {
    const gigData = {
      ...req.body,
      clientId: req.user.id,
    };

    // Parse milestones if string
    if (typeof gigData.milestones === 'string') {
      gigData.milestones = JSON.parse(gigData.milestones);
    }

    // Validate milestone amounts sum = budget
    if (gigData.milestones && gigData.milestones.length > 0 && gigData.status === 'Open') {
      const milestoneTotal = gigData.milestones.reduce((sum, m) => sum + (m.amount || 0), 0);
      if (Math.abs(milestoneTotal - gigData.budgetMax) > 0.01) {
        throw new ApiError(400, `Milestone amounts (${milestoneTotal}) must sum to the total budget (${gigData.budgetMax}).`);
      }
    }

    const gig = await Gig.create(gigData);

    // Trigger AI matching asynchronously if gig is Open
    if (gig.status === 'Open') {
      setImmediate(async () => {
        try {
          await computeMatchScores(gig);
          const MatchScore = require('../models/MatchScore');
          const matches = await MatchScore.find({ gigId: gig._id, totalScore: { $gte: 0.5 } });
          const io = req.app.get('io');
          if (io && matches.length > 0) {
            for (const m of matches) {
              createNotification(io, {
                userId: m.freelancerId,
                type: 'new_gig_match',
                message: `New gig matches your profile: "${gig.title}"`,
                referenceId: gig._id,
                referenceType: 'Gig',
              });
            }
          }
        } catch (err) {
          console.error("Background match score error:", err);
        }
      });
      
      const io = req.app.get('io');
      if (io) {
        const populatedGig = await Gig.findById(gig._id).populate('clientId', 'name email avatar');
        io.emit('new_gig', populatedGig);
      }
    }

    sendResponse(res, 201, true, 'Gig created.', { gig });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/gigs
 */
const listGigs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.projectType) filter.projectType = req.query.projectType;
    if (req.query.city) filter['location.city'] = { $regex: req.query.city, $options: 'i' };
    if (req.query.skills) {
      const skills = req.query.skills.split(',').map(s => s.trim());
      filter.requiredSkills = { $in: skills };
    }
    if (req.query.budgetMin || req.query.budgetMax) {
      filter.budgetMax = {};
      if (req.query.budgetMin) filter.budgetMax.$gte = parseFloat(req.query.budgetMin);
      if (req.query.budgetMax) filter.budgetMax.$lte = parseFloat(req.query.budgetMax);
    }

    // Only show open gigs to public (unless specific status requested)
    if (!req.query.status && !req.query.clientId) {
      filter.status = 'Open';
    }
    if (req.query.clientId) {
      filter.clientId = req.query.clientId;
    }

    let sortObj = { createdAt: -1 };
    if (req.query.sort === 'newest') sortObj = { createdAt: -1 };
    if (req.query.sort === 'oldest') sortObj = { createdAt: 1 };
    if (req.query.sort === 'budget_asc') sortObj = { budgetMax: 1 };
    if (req.query.sort === 'budget_desc') sortObj = { budgetMax: -1 };

    const [gigs, total] = await Promise.all([
      Gig.find(filter)
        .populate('clientId', 'name email avatar')
        .skip(skip)
        .limit(limit)
        .sort(sortObj),
      Gig.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Gigs fetched.', {
      data: gigs,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/gigs/:id
 */
const getGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id)
      .populate('clientId', 'name email avatar')
      .populate('assignedFreelancer', 'name email avatar')
      .populate('invitedFreelancers', 'name email avatar');

    if (!gig) throw new ApiError(404, 'Gig not found.');

    sendResponse(res, 200, true, 'Gig fetched.', { gig });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/gigs/:id
 */
const updateGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    if (gig.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'You can only edit your own gigs.');
    }

    if (['In Progress', 'Completed'].includes(gig.status)) {
      throw new ApiError(400, `Cannot edit a gig in '${gig.status}' status.`);
    }

    Object.assign(gig, req.body);
    await gig.save();

    // Re-compute match scores if skills changed and gig is Open
    if (req.body.requiredSkills && gig.status === 'Open') {
      setImmediate(() => computeMatchScores(gig));
    }

    sendResponse(res, 200, true, 'Gig updated.', { gig });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/gigs/:id
 */
const deleteGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    if (gig.clientId.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ApiError(403, 'You can only delete your own gigs.');
    }

    if (gig.status === 'In Progress') {
      throw new ApiError(400, 'Cannot delete a gig that is In Progress. Cancel it instead.');
    }

    const Proposal = require('../models/Proposal');
    const proposalCount = await Proposal.countDocuments({ gigId: gig._id });
    if (proposalCount > 0) {
      throw new ApiError(400, 'Cannot delete a gig that has received proposals.');
    }

    await Gig.findByIdAndDelete(req.params.id);
    sendResponse(res, 200, true, 'Gig deleted.');
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/gigs/:id/status
 */
const updateGigStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const gig = await Gig.findById(req.params.id);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    if (gig.clientId.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ApiError(403, 'Only the gig owner or admin can update the gig status.');
    }

    // State machine validation
    const validTransitions = {
      Draft: ['Open', 'Cancelled'],
      Open: ['In Progress', 'Cancelled'],
      'In Progress': ['Completed', 'Cancelled', 'Disputed'],
      Completed: [],
      Cancelled: [],
      Disputed: ['In Progress', 'Cancelled'],
    };

    if (!validTransitions[gig.status]?.includes(status)) {
      throw new ApiError(400, `Cannot transition from '${gig.status}' to '${status}'.`);
    }

    gig.status = status;
    await gig.save();

    // Notify parties
    const io = req.app.get('io');
    if (gig.assignedFreelancer) {
      createNotification(io, {
        userId: gig.assignedFreelancer,
        type: 'gig_status_changed',
        message: `Gig "${gig.title}" status changed to ${status}.`,
        referenceId: gig._id,
        referenceType: 'Gig',
      });
    }

    sendResponse(res, 200, true, `Gig status updated to ${status}.`, { gig });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/gigs/:id/attachments
 */
const uploadAttachment = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) throw new ApiError(404, 'Gig not found.');
    if (gig.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the gig owner can upload attachments.');
    }
    if (gig.attachments.length >= 5) {
      throw new ApiError(400, 'Maximum 5 attachments allowed.');
    }
    if (!req.file) throw new ApiError(400, 'No file uploaded.');

    const result = await uploadToCloudinary(req.file.buffer, 'gig-attachments');
    gig.attachments.push(result.url);
    await gig.save();

    sendResponse(res, 200, true, 'Attachment uploaded.', { attachments: gig.attachments });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/gigs/my-gigs
 */
const getMyGigs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let filter = {};
    if (req.user.role === 'client') {
      filter.clientId = req.user.id;
    } else if (req.user.role === 'freelancer') {
      filter.assignedFreelancer = req.user.id;
    }
    if (req.query.status) filter.status = req.query.status;

    const [gigs, total] = await Promise.all([
      Gig.find(filter)
        .populate('clientId', 'name email avatar')
        .populate('assignedFreelancer', 'name email avatar')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Gig.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'My gigs fetched.', {
      data: gigs,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createGig,
  listGigs,
  getGig,
  updateGig,
  deleteGig,
  updateGigStatus,
  uploadAttachment,
  getMyGigs,
};
