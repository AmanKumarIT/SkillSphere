const FreelancerProfile = require('../models/FreelancerProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { uploadToCloudinary } = require('../services/cloudinaryService');

/**
 * GET /api/profiles/me
 */
const getMyProfile = async (req, res, next) => {
  try {
    const profile = await FreelancerProfile.findOne({ userId: req.user.id }).populate('userId', 'name email avatar');
    if (!profile) {
      return sendResponse(res, 200, true, 'No profile found. Please create one.', { profile: null });
    }
    sendResponse(res, 200, true, 'Profile fetched.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/profiles/:userId
 */
const getProfileByUserId = async (req, res, next) => {
  try {
    const profile = await FreelancerProfile.findOne({ userId: req.params.userId }).populate('userId', 'name email avatar');
    if (!profile) {
      throw new ApiError(404, 'Profile not found.');
    }

    // Increment profile views
    profile.profileViews = (profile.profileViews || 0) + 1;
    await profile.save();

    sendResponse(res, 200, true, 'Profile fetched.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/profiles
 */
const createProfile = async (req, res, next) => {
  try {
    const existing = await FreelancerProfile.findOne({ userId: req.user.id });
    if (existing) {
      throw new ApiError(409, 'Profile already exists. Use PATCH to update.');
    }

    const profileData = {
      userId: req.user.id,
      ...req.body,
    };

    const profile = await FreelancerProfile.create(profileData);
    sendResponse(res, 201, true, 'Profile created.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/profiles/me
 */
const updateProfile = async (req, res, next) => {
  try {
    const profile = await FreelancerProfile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('userId', 'name email avatar');

    if (!profile) {
      throw new ApiError(404, 'Profile not found. Please create one first.');
    }

    sendResponse(res, 200, true, 'Profile updated.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/profiles/resume
 */
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No file uploaded.');
    }

    if (req.file.mimetype !== 'application/pdf') {
      throw new ApiError(400, 'Resume must be a PDF file.');
    }

    if (req.file.size > 5 * 1024 * 1024) {
      throw new ApiError(400, 'Resume must be under 5 MB.');
    }

    const result = await uploadToCloudinary(req.file.buffer, 'resumes', 'raw');

    const profile = await FreelancerProfile.findOneAndUpdate(
      { userId: req.user.id },
      { resumeUrl: result.url },
      { new: true }
    );

    if (!profile) {
      throw new ApiError(404, 'Profile not found. Please create your profile first.');
    }

    sendResponse(res, 200, true, 'Resume uploaded.', { resumeUrl: result.url });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/profiles/portfolio
 */
const addPortfolioItem = async (req, res, next) => {
  try {
    const { title, desc, tags } = req.body;
    let imageUrl = null;

    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'portfolio');
      imageUrl = result.url;
    }

    const profile = await FreelancerProfile.findOne({ userId: req.user.id });
    if (!profile) {
      throw new ApiError(404, 'Profile not found.');
    }

    if (profile.portfolio.length >= 10) {
      throw new ApiError(400, 'Maximum 10 portfolio items allowed.');
    }

    profile.portfolio.push({
      title,
      desc,
      imageUrl,
      tags: tags ? (typeof tags === 'string' ? JSON.parse(tags) : tags) : [],
    });

    await profile.save();
    sendResponse(res, 201, true, 'Portfolio item added.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/profiles/portfolio/:itemId
 */
const removePortfolioItem = async (req, res, next) => {
  try {
    const profile = await FreelancerProfile.findOne({ userId: req.user.id });
    if (!profile) throw new ApiError(404, 'Profile not found.');

    profile.portfolio = profile.portfolio.filter(
      (item) => item._id.toString() !== req.params.itemId
    );
    await profile.save();

    sendResponse(res, 200, true, 'Portfolio item removed.', { profile });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/profiles/avatar
 */
const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) throw new ApiError(400, 'No file uploaded.');

    const result = await uploadToCloudinary(req.file.buffer, 'avatars');

    await User.findByIdAndUpdate(req.user.id, { avatar: result.url });

    sendResponse(res, 200, true, 'Avatar uploaded.', { avatar: result.url });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/profiles - List all freelancer profiles (paginated)
 */
const listProfiles = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.skill) {
      filter['skills.name'] = { $regex: req.query.skill, $options: 'i' };
    }
    if (req.query.city) {
      filter['location.city'] = { $regex: req.query.city, $options: 'i' };
    }

    const [profiles, total] = await Promise.all([
      FreelancerProfile.find(filter)
        .populate('userId', 'name email avatar')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      FreelancerProfile.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Profiles fetched.', {
      data: profiles,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  getProfileByUserId,
  createProfile,
  updateProfile,
  uploadResume,
  addPortfolioItem,
  removePortfolioItem,
  uploadAvatar,
  listProfiles,
};
