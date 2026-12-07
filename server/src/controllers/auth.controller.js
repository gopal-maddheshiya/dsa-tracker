const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken } = require('../utils/token');
const { isValidHandleFormat, verifyExternalHandle } = require('../services/profileSyncService');
const { isEmailConfigured, sendPasswordResetEmail } = require('../services/emailService');

// Basic email regex format check
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const MAX_PASSWORD_LENGTH = 128;
const GOOGLE_FETCH_TIMEOUT_MS = 7000;
const getBodyObject = (req) =>
  req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

const toSafeAvatarUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = GOOGLE_FETCH_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/signup
 * @access  Public
 */
const signup = async (req, res, next) => {
  try {
    const { name, email, password } = getBodyObject(req);

    // 1. Input Validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required and cannot be empty',
      });
    }

    if (!email || typeof email !== 'string' || !email.trim() || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required',
      });
    }

    if (
      !password ||
      typeof password !== 'string' ||
      password.length < 6 ||
      password.length > MAX_PASSWORD_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: `Password is required and must be between 6 and ${MAX_PASSWORD_LENGTH} characters long`,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    // 2. Check for existing user
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // 3. Hash password explicitly
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 4. Create user record
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    });

    // 5. Generate authentication token
    const token = generateToken(user._id, undefined, user.tokenVersion || 0);

    // 6. Return safe response
    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: formatUserResponse(user),
        token,
      },
    });
  } catch (error) {
    // Defensive check for concurrent duplicate key error (code 11000)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }
    next(error);
  }
};

/**
 * @desc    Authenticate user & return token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = getBodyObject(req);

    // 1. Input Validation
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Find user and explicitly select passwordHash + tokenVersion
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +tokenVersion');
    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // 3. Verify password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // 4. Generate token
    const token = generateToken(user._id, undefined, user.tokenVersion || 0);

    // 5. Return safe response
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: formatUserResponse(user),
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

const formatUserResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  targetRole:
    user.targetRole !== undefined && user.targetRole !== null
      ? user.targetRole
      : 'Software Development Engineer',
  preferredLanguage: user.preferredLanguage || 'C++',
  bio: user.bio || '',
  leetcodeHandle: user.leetcodeHandle || '',
  codeforcesHandle: user.codeforcesHandle || '',
  githubHandle: user.githubHandle || '',
  gfgHandle: user.gfgHandle || '',
  hackerrankHandle: user.hackerrankHandle || '',
  profileSync: {
    leetcode: {
      connectedAt: user.profileSync?.leetcode?.connectedAt || null,
      lastSyncedAt: user.profileSync?.leetcode?.lastSyncedAt || null,
      lastError: user.profileSync?.leetcode?.lastError || '',
    },
    codeforces: {
      connectedAt: user.profileSync?.codeforces?.connectedAt || null,
      lastSyncedAt: user.profileSync?.codeforces?.lastSyncedAt || null,
      lastError: user.profileSync?.codeforces?.lastError || '',
    },
  },
  dailyGoal: user.dailyGoal || 2,
  reviewPreset: user.reviewPreset || 'balanced',
  avatar: user.avatar || '',
  hasPassword: Boolean(user.passwordHash),
});

/**
 * @desc    Get currently authenticated user identity
 * @route   GET /api/auth/me
 * @access  Private (Requires JWT)
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('+passwordHash +tokenVersion');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile or password
 * @route   PUT /api/auth/profile
 * @access  Private (Requires JWT)
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('+passwordHash +tokenVersion');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists',
      });
    }

    const {
      name,
      currentPassword,
      newPassword,
      targetRole,
      preferredLanguage,
      bio,
      leetcodeHandle,
      codeforcesHandle,
      githubHandle,
      gfgHandle,
      hackerrankHandle,
      dailyGoal,
      reviewPreset,
    } = getBodyObject(req);

    // 1. Update Name (if supplied)
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Name cannot be empty',
        });
      }
      user.name = name.trim();
    }

    // 2. Update Developer Profile Fields
    if (targetRole !== undefined) {
      if (typeof targetRole !== 'string') {
        return res.status(400).json({ success: false, message: 'Target role must be a string' });
      }
      user.targetRole = targetRole.trim();
    }
    if (preferredLanguage !== undefined) {
      if (typeof preferredLanguage !== 'string') {
        return res.status(400).json({ success: false, message: 'Preferred language must be a string' });
      }
      user.preferredLanguage = preferredLanguage.trim();
    }
    if (bio !== undefined) {
      if (typeof bio !== 'string') {
        return res.status(400).json({ success: false, message: 'Bio must be a string' });
      }
      user.bio = bio.trim();
    }
    if (leetcodeHandle !== undefined) {
      if (typeof leetcodeHandle !== 'string') {
        return res.status(400).json({ success: false, message: 'LeetCode handle must be a string' });
      }
      const nextHandle = leetcodeHandle.trim();
      if (nextHandle && !isValidHandleFormat(nextHandle)) {
        return res.status(400).json({
          success: false,
          message: 'LeetCode handle contains invalid characters',
        });
      }
      if (nextHandle !== (user.leetcodeHandle || '')) {
        if (nextHandle) {
          const check = await verifyExternalHandle('leetcode', nextHandle);
          if (!check.valid) {
            return res.status(400).json({ success: false, message: check.message });
          }
          user.profileSync = user.profileSync || {};
          user.profileSync.leetcode = {
            connectedAt: new Date(),
            lastSyncedAt: null,
            lastError: '',
          };
        } else if (user.profileSync?.leetcode) {
          user.profileSync.leetcode = {
            connectedAt: null,
            lastSyncedAt: null,
            lastError: '',
          };
        }
        user.markModified('profileSync');
      }
      user.leetcodeHandle = nextHandle;
    }
    if (codeforcesHandle !== undefined) {
      if (typeof codeforcesHandle !== 'string') {
        return res.status(400).json({ success: false, message: 'Codeforces handle must be a string' });
      }
      const nextHandle = codeforcesHandle.trim();
      if (nextHandle && !isValidHandleFormat(nextHandle)) {
        return res.status(400).json({
          success: false,
          message: 'Codeforces handle contains invalid characters',
        });
      }
      if (nextHandle !== (user.codeforcesHandle || '')) {
        if (nextHandle) {
          const check = await verifyExternalHandle('codeforces', nextHandle);
          if (!check.valid) {
            return res.status(400).json({ success: false, message: check.message });
          }
          user.profileSync = user.profileSync || {};
          user.profileSync.codeforces = {
            connectedAt: new Date(),
            lastSyncedAt: null,
            lastError: '',
          };
        } else if (user.profileSync?.codeforces) {
          user.profileSync.codeforces = {
            connectedAt: null,
            lastSyncedAt: null,
            lastError: '',
          };
        }
        user.markModified('profileSync');
      }
      user.codeforcesHandle = nextHandle;
    }
    if (githubHandle !== undefined) {
      if (typeof githubHandle !== 'string') {
        return res.status(400).json({ success: false, message: 'GitHub handle must be a string' });
      }
      const nextHandle = githubHandle.trim();
      if (nextHandle && !isValidHandleFormat(nextHandle)) {
        return res.status(400).json({
          success: false,
          message: 'GitHub handle contains invalid characters',
        });
      }
      user.githubHandle = nextHandle;
    }
    if (gfgHandle !== undefined) {
      if (typeof gfgHandle !== 'string') {
        return res.status(400).json({ success: false, message: 'GeeksforGeeks handle must be a string' });
      }
      const nextHandle = gfgHandle.trim();
      if (nextHandle && !isValidHandleFormat(nextHandle)) {
        return res.status(400).json({
          success: false,
          message: 'GeeksforGeeks handle contains invalid characters',
        });
      }
      user.gfgHandle = nextHandle;
    }
    if (hackerrankHandle !== undefined) {
      if (typeof hackerrankHandle !== 'string') {
        return res.status(400).json({ success: false, message: 'HackerRank handle must be a string' });
      }
      const nextHandle = hackerrankHandle.trim();
      if (nextHandle && !isValidHandleFormat(nextHandle)) {
        return res.status(400).json({
          success: false,
          message: 'HackerRank handle contains invalid characters',
        });
      }
      user.hackerrankHandle = nextHandle;
    }
    if (dailyGoal !== undefined) {
      const parsedGoal = Number(dailyGoal);
      if (!Number.isInteger(parsedGoal) || parsedGoal < 1 || parsedGoal > 10) {
        return res.status(400).json({
          success: false,
          message: 'Daily goal must be a whole number between 1 and 10',
        });
      }
      user.dailyGoal = parsedGoal;
    }
    if (reviewPreset !== undefined) {
      if (typeof reviewPreset !== 'string' || !['balanced', 'aggressive', 'relaxed'].includes(reviewPreset)) {
        return res.status(400).json({
          success: false,
          message: 'Review preset must be balanced, aggressive, or relaxed',
        });
      }
      user.reviewPreset = reviewPreset;
    }

    // 3. Change Password (if supplied)
    let rotatedToken = null;
    if (newPassword !== undefined && newPassword !== '') {
      if (user.passwordHash) {
        if (
          !currentPassword ||
          typeof currentPassword !== 'string' ||
          currentPassword.length > MAX_PASSWORD_LENGTH
        ) {
          return res.status(400).json({
            success: false,
            message: 'Current password is required to set a new password',
          });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isMatch) {
          return res.status(400).json({
            success: false,
            message: 'Current password is incorrect',
          });
        }
      }

      if (
        typeof newPassword !== 'string' ||
        newPassword.length < 6 ||
        newPassword.length > MAX_PASSWORD_LENGTH
      ) {
        return res.status(400).json({
          success: false,
          message: `New password must be between 6 and ${MAX_PASSWORD_LENGTH} characters long`,
        });
      }

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      rotatedToken = generateToken(user._id, undefined, user.tokenVersion);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Account details updated successfully',
      data: {
        user: formatUserResponse(user),
        ...(rotatedToken && { token: rotatedToken }),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate with Google OAuth ID token credential
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleLogin = async (req, res, next) => {
  try {
    const { credential, accessToken } = getBodyObject(req);
    const hasAccessToken = typeof accessToken === 'string' && accessToken.trim().length > 0;
    const hasCredential = typeof credential === 'string' && credential.trim().length > 0;

    if (!hasCredential && !hasAccessToken) {
      return res.status(400).json({
        success: false,
        message: 'A valid Google credential or access token is required',
      });
    }

    const configuredIds = (process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_ALLOWED_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (process.env.NODE_ENV === 'production' && configuredIds.length === 0) {
      return res.status(503).json({
        success: false,
        message: 'Google authentication is not configured on the server',
      });
    }

    let payload;
    if (hasAccessToken) {
      const trimmedToken = accessToken.trim();
      // Validate token audience and verified email via Google tokeninfo, and fetch profile via userinfo
      const [tokenInfoRes, userInfoRes] = await Promise.all([
        fetchWithTimeout(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(trimmedToken)}`
        ),
        fetchWithTimeout('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${trimmedToken}` },
        }),
      ]);

      if (!tokenInfoRes.ok || !userInfoRes.ok) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired Google access token',
        });
      }

      const [tokenInfo, userInfo] = await Promise.all([
        tokenInfoRes.json(),
        userInfoRes.json(),
      ]);

      payload = {
        ...userInfo,
        sub: tokenInfo.sub || userInfo.sub,
        email: tokenInfo.email || userInfo.email,
        email_verified: tokenInfo.email_verified ?? userInfo.email_verified,
        aud: tokenInfo.aud || userInfo.aud,
      };
    } else {
      // Verify ID token with Google's tokeninfo API
      const googleRes = await fetchWithTimeout(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential.trim())}`
      );

      if (!googleRes.ok) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired Google credential',
        });
      }
      payload = await googleRes.json();
    }

    const { email, sub: googleId, name, picture, aud, email_verified: emailVerified } = payload;

    if (!email || !googleId) {
      return res.status(400).json({
        success: false,
        message: 'Google account does not provide a valid verified identity',
      });
    }

    const isEmailVerified = emailVerified === true || emailVerified === 'true';
    if (!isEmailVerified) {
      return res.status(401).json({
        success: false,
        message: 'Google account email address is not verified',
      });
    }

    // Verify audience strictly matches configured Google Client ID
    if (configuredIds.length > 0 && !configuredIds.includes(aud)) {
      return res.status(401).json({
        success: false,
        message: 'Google credential was not issued for this application',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const safeAvatar = toSafeAvatarUrl(picture);

    // Find existing user by googleId or verified email
    let user = await User.findOne({
      $or: [{ googleId }, { email: normalizedEmail }],
    }).select('+passwordHash +tokenVersion');

    if (user) {
      let needsSave = false;
      if (!user.googleId) {
        user.googleId = googleId;
        needsSave = true;
      }
      if (!user.avatar && safeAvatar) {
        user.avatar = safeAvatar;
        needsSave = true;
      }
      if (needsSave) {
        await user.save();
      }
    } else {
      try {
        user = await User.create({
          name: typeof name === 'string' && name.trim() ? name.trim() : 'Google User',
          email: normalizedEmail,
          googleId,
          avatar: safeAvatar,
        });
      } catch (createErr) {
        if (createErr.code === 11000) {
          user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +tokenVersion');
          if (!user) throw createErr;
          let needsSync = false;
          if (!user.googleId) {
            user.googleId = googleId;
            needsSync = true;
          }
          if (!user.avatar && safeAvatar) {
            user.avatar = safeAvatar;
            needsSync = true;
          }
          if (needsSync) {
            await user.save();
          }
        } else {
          throw createErr;
        }
      }
    }

    const token = generateToken(user._id, undefined, user.tokenVersion || 0);

    return res.status(200).json({
      success: true,
      message: 'Google authentication successful',
      data: {
        user: formatUserResponse(user),
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Initiate password reset by generating a secure token
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = getBodyObject(req);
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isProd =
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_INSECURE_RESET_PREVIEW !== 'true';

    if (isProd && !isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'EMAIL_NOT_CONFIGURED',
        message:
          'Password reset email delivery is not configured on this server yet. Please sign in with Google if linked.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });

    // Generic safe message if user not found (prevents email enumeration)
    if (!user) {
      return res.status(200).json({
        success: true,
        message: isProd
          ? 'If an account exists with that email, password reset instructions have been sent.'
          : 'If an account exists with that email, password reset instructions have been generated.',
      });
    }

    // Generate secure 32-byte hex token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Set 1-hour expiration
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
    await user.save();

    const primaryOrigin = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/+$/, '') || 'http://localhost:5173';
    const resetUrl = `${primaryOrigin}/reset-password?token=${rawToken}`;

    if (isProd) {
      await sendPasswordResetEmail({
        toEmail: user.email,
        userName: user.name,
        resetUrl,
      });
    }

    // In production, tokens are strictly emailed; in dev/test they are returned for local testing
    const responsePayload = {
      success: true,
      message: isProd
        ? 'If an account exists with that email, password reset instructions have been sent.'
        : 'If an account exists with that email, password reset instructions have been generated.',
    };

    if (!isProd) {
      responsePayload.data = {
        resetToken: rawToken,
        resetUrl,
      };
    }

    return res.status(200).json(responsePayload);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password using valid reset token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const body = getBodyObject(req);
    const { token } = body;
    const newPassword = body.newPassword || body.password;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is required',
      });
    }

    if (
      !newPassword ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6 ||
      newPassword.length > MAX_PASSWORD_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: `New password is required and must be between 6 and ${MAX_PASSWORD_LENGTH} characters long`,
      });
    }

    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+passwordHash +tokenVersion');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const authToken = generateToken(user._id, undefined, user.tokenVersion);

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. You are now logged in.',
      data: {
        user: formatUserResponse(user),
        token: authToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signup,
  login,
  getMe,
  updateProfile,
  googleLogin,
  forgotPassword,
  resetPassword,
};
