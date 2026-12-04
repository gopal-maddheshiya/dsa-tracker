const mongoose = require('mongoose');
const User = require('../models/User');
const { verifyToken } = require('../utils/token');

/**
 * Authentication Middleware
 * Validates incoming HTTP requests containing a Bearer token in the Authorization header.
 * Verifies user existence and tokenVersion to invalidate revoked/post-password-reset JWTs.
 * Attaches decoded user identity ({ userId }) to req.user on success.
 */
const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Bearer token missing or malformed',
    });
  }

  const token = authHeader.split(' ')[1];

  if (!token || !token.trim()) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Token missing after Bearer scheme',
    });
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded?.userId || !mongoose.Types.ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token',
      });
    }

    const user = await User.findById(decoded.userId).select('_id tokenVersion').lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists',
      });
    }

    const tokenVersion = Number.isInteger(decoded.tv) ? decoded.tv : 0;
    const currentVersion = Number.isInteger(user.tokenVersion) ? user.tokenVersion : 0;
    if (tokenVersion !== currentVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session expired due to password change. Please log in again.',
      });
    }

    req.user = {
      userId: user._id.toString(),
    };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }
};

module.exports = {
  requireAuth,
};
