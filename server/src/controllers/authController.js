const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const supabase = require('../config/supabase');
const jwt = require('jsonwebtoken');

/**
 * POST /api/auth/sync
 * Syncs a Supabase user to the MongoDB User collection.
 * Called after Supabase signup/login from the client.
 */
const syncUser = async (req, res, next) => {
  try {
    const { id, email, role, name, supabaseId } = req.user;
    const actualSupabaseId = supabaseId || id;

    let user = await User.findOne({ email });

    if (!user) {
      // Create user in MongoDB (mirrors Supabase user)
      user = await User.create({
        name: name || req.body.name || email.split('@')[0],
        email,
        role: role || 'freelancer',
        isVerified: true, // Supabase handles email verification
        supabaseId: actualSupabaseId,
      });
    } else {
      // Update supabaseId if not set
      if (!user.supabaseId) {
        user.supabaseId = actualSupabaseId;
        await user.save();
      }
    }

    sendResponse(res, 200, true, 'User synced.', { user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res, next) => {
  try {
    res.clearCookie('refreshToken');
    sendResponse(res, 200, true, 'Logged out successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.user.email });
    if (!user) throw new ApiError(404, 'User not found.');

    sendResponse(res, 200, true, 'User fetched.', { user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/admin-login
 */
const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Check credentials against environment variables
    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      // Create a JWT specific for admin
      const token = jwt.sign(
        { email, role: 'admin' },
        process.env.JWT_SECRET || 'your_jwt_secret_min_32_characters_long',
        { expiresIn: '1d' }
      );
      
      return sendResponse(res, 200, true, 'Admin logged in successfully.', {
        token,
        user: { email, role: 'admin', name: process.env.ADMIN_NAME || 'Admin' }
      });
    }

    throw new ApiError(401, 'Invalid admin credentials');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  syncUser,
  logout,
  getMe,
  adminLogin
};
