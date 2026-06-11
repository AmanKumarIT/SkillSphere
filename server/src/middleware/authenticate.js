const supabase = require('../config/supabase');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

/**
 * Middleware: Verify Supabase JWT from Authorization header or custom Admin JWT
 * Attaches req.user = { id, email, role }
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. No token provided.');
    }

    const token = authHeader.split(' ')[1];

    // 1. Try decoding as our custom Admin JWT first
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'your_jwt_secret_min_32_characters_long'
      );
      if (decoded && decoded.role === 'admin') {
        req.user = {
          id: '000000000000000000000000',
          email: decoded.email,
          role: 'admin',
        };
        return next();
      }
    } catch (err) {
      // Not our custom JWT (or it's expired). Fall through to Supabase.
    }

    // 2. Verify the Supabase JWT and get user
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      throw new ApiError(401, 'Invalid or expired token.');
    }

    // Attach user info — role comes from user_metadata set during signup
    let mongoUser = await User.findOne({ supabaseId: user.id });

    if (!mongoUser) {
      mongoUser = await User.findOne({ email: user.email });
    }

    if (!mongoUser) {
      if (req.originalUrl && req.originalUrl.includes('/api/auth/sync')) {
        req.user = {
          id: user.id,
          supabaseId: user.id,
          email: user.email,
          role: user.user_metadata?.role || 'freelancer',
          name: user.user_metadata?.name,
        };
        return next();
      }
      throw new ApiError(404, 'User record not found');
    }

    // Allow user to switch between client and freelancer via Supabase user_metadata
    let currentRole = mongoUser.role;
    let rawTokenRole = user.user_metadata?.role;
    let tokenRole = Array.isArray(rawTokenRole) ? rawTokenRole[0] : rawTokenRole;
    if (typeof tokenRole === 'string') tokenRole = tokenRole.toLowerCase();

    if (currentRole !== 'admin' && tokenRole && ['client', 'freelancer'].includes(tokenRole)) {
      currentRole = tokenRole;
      if (mongoUser.role !== tokenRole) {
        mongoUser.role = tokenRole;
        await mongoUser.save();
      }
    }

    req.user = {
      id: mongoUser._id.toString(),
      supabaseId: user.id,
      email: mongoUser.email,
      role: currentRole,
    };
    console.log('[AUTH DEBUG]', { email: mongoUser.email, mongoRole: mongoUser.role, rawTokenRole: user.user_metadata?.role, resolvedRole: currentRole });
    // req.user = {
    //   id: user.id,
    //   email: user.email,
    //   role: user.user_metadata?.role || 'freelancer',
    // };
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
    } else {
      next(new ApiError(401, 'Invalid or expired token.'));
    }
  }
};

module.exports = authenticate;
