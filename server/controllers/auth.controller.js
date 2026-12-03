import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Organization from '../models/Organization.js';
import { getOrCreateSubscription } from '../services/tokenWallet.service.js';
import OtpVerification from '../models/OtpVerification.js';
import PlatformSettings from '../models/PlatformSettings.js';
import ActivityLog from '../models/ActivityLog.js';
import { sendOtpEmail, isEmailDeliveryError } from '../utils/emailService.js';
import { notifySuperAdminOrgRegistration } from '../services/notificationService.js';
import { verifyGoogleIdToken } from '../utils/googleAuth.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES, ORG_STATUS } from '../config/constants.js';
import { getJwtAccessSecret, getJwtRefreshSecret } from '../config/env.js';

// JWT Generation Helpers
const generateTokens = (user) => {
  const payload = {
    id: user._id,
    role: user.role,
    email: user.email,
    organizationId: user.organizationId || null,
  };

  const accessExpiry = String(process.env.JWT_ACCESS_EXPIRY || '15m').trim() || '15m';
  const refreshExpiry = String(process.env.JWT_REFRESH_EXPIRY || '7d').trim() || '7d';

  const accessToken = jwt.sign(payload, getJwtAccessSecret(), {
    expiresIn: accessExpiry,
  });

  const refreshToken = jwt.sign(payload, getJwtRefreshSecret(), {
    expiresIn: refreshExpiry,
  });

  return { accessToken, refreshToken };
};

const handleAuthEmailError = (res, next, error) => {
  if (isEmailDeliveryError(error)) {
    return errorResponse(res, error.statusCode || 503, error.message);
  }
  return next(error);
};

const dispatchAuthOtpEmail = async (email, rawOtp, purpose, { cleanupOnFailure = true } = {}) => {
  try {
    await sendOtpEmail(email, rawOtp, purpose);
  } catch (mailErr) {
    if (cleanupOnFailure) {
      await OtpVerification.deleteMany({ email, purpose }).catch(() => {});
    }
    throw mailErr;
  }
};

const getRefreshCookieOptions = () => {
  const hasHttpsClient = (process.env.CLIENT_URL || '')
    .split(',')
    .some((origin) => origin.trim().toLowerCase().startsWith('https://'));
  const isProdHttps =
    hasHttpsClient ||
    (process.env.NODE_ENV === 'production' &&
      !(process.env.CLIENT_URL || '').toLowerCase().includes('http://localhost'));

  return {
    httpOnly: true,
    secure: isProdHttps,
    sameSite: isProdHttps ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
};

const setCookieToken = (res, refreshToken) => {
  res.cookie('smartq_refresh_token', refreshToken, getRefreshCookieOptions());
};

// Generates a cryptographically secure 6-digit numeric OTP
const generateNumericOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/* ==========================================================================
   1. REGISTRATION WORKFLOW WITH REAL EMAIL OTP
   ========================================================================== */

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      role = ROLES.CUSTOMER,
      organizationName,
      category,
      address,
      city,
      registrationNumber,
    } = req.body;

    if (!name || !email || !password) {
      return errorResponse(res, 400, 'Name, email, and password are required.');
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return errorResponse(res, 409, 'An account with this email address already exists.');
    }

    if (password.length < 6) {
      return errorResponse(res, 400, 'Password must be at least 6 characters long.');
    }

    // Role safety: reject public registration of staff or super_admin
    if (role && (role === ROLES.SUPER_ADMIN || role === ROLES.STAFF)) {
      return errorResponse(
        res,
        403,
        'Public registration is only permitted for Customer or Organization Admin. Staff and Super Admin accounts cannot be created publicly.'
      );
    }

    // Role assignment: public registrations can only be Customer or Org Admin
    const allowedRole = role === ROLES.ORG_ADMIN ? ROLES.ORG_ADMIN : ROLES.CUSTOMER;

    // Hash password for temporary payload
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate secure 6-digit OTP
    const rawOtp = generateNumericOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000); // 5 mins
    const resendAfter = new Date(now.getTime() + 60 * 1000); // 60s cooldown

    // Store payload in temporary OtpVerification record
    await OtpVerification.deleteMany({ email: cleanEmail, purpose: 'registration' });

    await OtpVerification.create({
      email: cleanEmail,
      otpHash,
      purpose: 'registration',
      payload: {
        name: name.trim(),
        email: cleanEmail,
        phone: phone ? phone.trim() : '',
        passwordHash,
        role: allowedRole,
        orgData:
          allowedRole === ROLES.ORG_ADMIN
            ? {
                organizationName: organizationName || `${name.trim()}'s Facility`,
                category: category || 'General Services',
                address: address || '',
                city: city || '',
                registrationNumber: registrationNumber || '',
              }
            : null,
      },
      attempts: 0,
      maxAttempts: 5,
      resendAfter,
      expiresAt,
    });

    // Send Real OTP via configured email service
    await dispatchAuthOtpEmail(cleanEmail, rawOtp, 'registration');

    return successResponse(res, 200, 'Verification code sent to your email address.', {
      requireOtp: true,
      email: cleanEmail,
      purpose: 'registration',
    });
  } catch (error) {
    return handleAuthEmailError(res, next, error);
  }
};

export const verifyRegistrationOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) {
      return errorResponse(res, 400, 'Email and verification code are required.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const record = await OtpVerification.findOne({ email: cleanEmail, purpose: 'registration' });

    if (!record) {
      return errorResponse(
        res,
        400,
        'Verification code has expired or was not requested. Please sign up again.'
      );
    }

    if (new Date() > record.expiresAt) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 400, 'Verification code has expired. Please request a new one.');
    }

    if (record.attempts >= record.maxAttempts) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(
        res,
        429,
        'Too many invalid verification attempts. Please register again.'
      );
    }

    // Compare OTP securely using bcrypt
    const isValidOtp = await bcrypt.compare(String(otp).trim(), record.otpHash);
    if (!isValidOtp) {
      record.attempts += 1;
      await record.save();
      const remaining = record.maxAttempts - record.attempts;
      return errorResponse(
        res,
        400,
        `Invalid verification code. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'Code invalidated.'}`
      );
    }

    // OTP Verified! Create permanent MongoDB user account
    const { payload } = record;
    if (!payload) {
      return errorResponse(res, 500, 'Registration data is missing. Please sign up again.');
    }

    // Verify email was not registered in between
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 409, 'An account with this email address already exists.');
    }

    let organization = null;
    let organizationId = null;

    const userId = new mongoose.Types.ObjectId();

    if (payload.role === ROLES.ORG_ADMIN && payload.orgData) {
      const orgId = new mongoose.Types.ObjectId();
      organizationId = orgId;

      const orgAddress =
        typeof payload.orgData.address === 'string'
          ? payload.orgData.address
          : (payload.orgData.address?.street || '');

      organization = new Organization({
        _id: orgId,
        name: payload.orgData.organizationName,
        category: payload.orgData.category || 'General Services',
        registrationNumber: payload.orgData.registrationNumber || '',
        email: cleanEmail,
        phone: payload.phone || '',
        status: ORG_STATUS.APPROVED,
        address: orgAddress,
        city: payload.orgData.city || '',
        adminId: userId,
      });

      await organization.save();

      // Provision initial 500 free tokens (one-time allocation)
      try {
        await getOrCreateSubscription(organization._id);
      } catch (subErr) {
        console.error('Subscription allocation note:', subErr.message);
      }
    }

    const user = new User({
      _id: userId,
      name: payload.name,
      email: cleanEmail,
      phone: payload.phone || '',
      password: payload.passwordHash,
      role: payload.role,
      status: 'active',
      isEmailVerified: true,
      isProfileComplete: true,
      organizationId,
    });

    await user.save();

    // Notify Super Admin if an Organization was registered
    if (organization) {
      notifySuperAdminOrgRegistration(organization, user).catch((err) =>
        console.error('[AuthController] Error sending super admin org notification:', err.message)
      );
    }

    // Clean up verification record
    await OtpVerification.deleteOne({ _id: record._id });

    try {
      await ActivityLog.create({
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        action: 'USER_REGISTER_VERIFIED',
        details: `Account created and email verified for ${user.name} (${cleanEmail}).`,
      });
    } catch (logErr) {
      // Non-fatal
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setCookieToken(res, refreshToken);

    return successResponse(res, 201, 'Email verified and account registered successfully!', {
      user: user.toJSON(),
      organization,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

/* ==========================================================================
   2. LOGIN WORKFLOW WITH REAL EMAIL OTP (2FA)
   ========================================================================== */

export const login = async (req, res, next) => {
  try {
    const { identifier, email, phone, password } = req.body || {};
    const rawIdentifier = identifier ?? email ?? phone ?? '';
    const cleanId = String(rawIdentifier).trim().toLowerCase();

    if (!cleanId || typeof password !== 'string' || !password) {
      return errorResponse(res, 400, 'Email/Phone and password are required.');
    }

    // Find account by email or phone
    const user = await User.findOne({
      $or: [
        { email: cleanId },
        { phone: cleanId },
        { phone: cleanId.replace(/[\s-]/g, '') },
      ],
    }).select('+password');

    if (!user) {
      return errorResponse(res, 401, 'Invalid email/phone or password.');
    }

    if (user.status === 'suspended') {
      return errorResponse(
        res,
        403,
        'Your account has been suspended. Please contact platform support.'
      );
    }

    // Check if account was registered with Google OAuth without a password
    if (user.authProvider === 'google' && !user.password) {
      return errorResponse(
        res,
        400,
        'This account was registered with Google Sign-In. Please click "Continue with Google" above to log in.'
      );
    }

    if (!user.password) {
      return errorResponse(res, 401, 'Invalid email/phone or password.');
    }

    // Verify password with bcrypt
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email/phone or password.');
    }

    // Check organization approval status if org_admin
    if (user.role === ROLES.ORG_ADMIN && user.organizationId) {
      const org = await Organization.findById(user.organizationId);
      if (org && org.status === ORG_STATUS.REJECTED) {
        return errorResponse(
          res,
          403,
          `Your organization application was rejected: ${org.rejectionReason || 'Contact support'}`
        );
      }
    }

    // Generate real OTP for Two-Factor login confirmation
    const rawOtp = generateNumericOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000); // 5 mins
    const resendAfter = new Date(now.getTime() + 60 * 1000); // 60s cooldown

    await OtpVerification.deleteMany({ email: user.email, purpose: 'login' });

    await OtpVerification.create({
      email: user.email,
      otpHash,
      purpose: 'login',
      payload: { userId: user._id },
      attempts: 0,
      maxAttempts: 5,
      resendAfter,
      expiresAt,
    });

    // Send Real OTP to user's registered email
    try {
      await dispatchAuthOtpEmail(user.email, rawOtp, 'login', {
        cleanupOnFailure: process.env.NODE_ENV === 'production',
      });
    } catch (mailErr) {
      console.warn(`[MAIL NOTICE] Email dispatch to ${user.email} notice:`, mailErr.message);
      if (process.env.NODE_ENV === 'production') {
        throw mailErr;
      }
    }

    return successResponse(res, 200, 'Two-factor verification code sent to your registered email.', {
      requireOtp: true,
      email: user.email,
      purpose: 'login',
    });
  } catch (error) {
    return handleAuthEmailError(res, next, error);
  }
};

export const verifyLoginOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) {
      return errorResponse(res, 400, 'Email and verification code are required.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const record = await OtpVerification.findOne({ email: cleanEmail, purpose: 'login' });

    if (!record) {
      return errorResponse(res, 400, 'Verification code expired or not requested. Please log in again.');
    }

    if (new Date() > record.expiresAt) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 400, 'Verification code has expired. Please request a new one.');
    }

    if (record.attempts >= record.maxAttempts) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 429, 'Too many invalid attempts. Please log in again.');
    }

    const isValidOtp = await bcrypt.compare(String(otp).trim(), record.otpHash);
    if (!isValidOtp) {
      record.attempts += 1;
      await record.save();
      const remaining = record.maxAttempts - record.attempts;
      return errorResponse(
        res,
        400,
        `Invalid verification code. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'Code invalidated.'}`
      );
    }

    // OTP verified! Retrieve user and organization
    const user = await User.findById(record.payload?.userId);
    if (!user) {
      return errorResponse(res, 404, 'User account not found.');
    }

    let organization = null;
    if (user.organizationId) {
      organization = await Organization.findById(user.organizationId);
    }

    // Invalidate OTP record
    await OtpVerification.deleteOne({ _id: record._id });

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const { accessToken, refreshToken } = generateTokens(user);
    setCookieToken(res, refreshToken);

    try {
      await ActivityLog.create({
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        action: 'LOGIN_2FA_SUCCESS',
        details: `User ${user.name} logged in successfully with email OTP.`,
      });
    } catch (logErr) {
      // Non-fatal
    }

    return successResponse(res, 200, 'Login successful.', {
      user: user.toJSON(),
      organization,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

/* ==========================================================================
   3. GOOGLE OAUTH 2.0 LOGIN & REGISTRATION
   ========================================================================== */

export const getGoogleClientId = async (req, res, next) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '';
    return successResponse(res, 200, 'Google client ID retrieved', {
      clientId,
      configured: Boolean(clientId && !clientId.includes('your_google_client_id_here')),
    });
  } catch (error) {
    next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return errorResponse(res, 400, 'Google credential token is required.');
    }

    // Verify Google ID token using official Google Auth Library
    const googleProfile = await verifyGoogleIdToken(credential);
    const { googleId, email, name, picture } = googleProfile;

    // Check if account already exists with googleId or email
    let user = await User.findOne({
      $or: [{ googleId }, { email }],
    });

    if (user) {
      // If user exists, link googleId and profilePicture if not already linked
      let modified = false;
      if (!user.googleId) {
        user.googleId = googleId;
        user.isEmailVerified = true;
        modified = true;
      }
      if (!user.profilePicture && picture) {
        user.profilePicture = picture;
        modified = true;
      }
      if (modified) {
        await user.save();
      }

      if (user.status === 'suspended') {
        return errorResponse(
          res,
          403,
          'Your account has been suspended. Please contact platform support.'
        );
      }

      // Check if profile is complete
      if (!user.isProfileComplete || !user.phone) {
        const tempToken = jwt.sign(
          { googleId, email, name: user.name || name, picture: user.profilePicture || picture },
          getJwtAccessSecret(),
          { expiresIn: '30m' }
        );

        return successResponse(res, 200, 'Please complete your profile to continue.', {
          isNewUser: false,
          isProfileComplete: false,
          googleProfile: {
            name: user.name || name,
            email,
            picture: user.profilePicture || picture,
            googleId,
          },
          tempToken,
        });
      }

      let organization = null;
      if (user.organizationId) {
        organization = await Organization.findById(user.organizationId);
      }

      user.lastLogin = new Date();
      await user.save();

      const { accessToken, refreshToken } = generateTokens(user);
      setCookieToken(res, refreshToken);

      try {
        await ActivityLog.create({
          actorId: user._id,
          userId: user._id,
          organizationId: user.organizationId,
          actorName: user.name,
          actorRole: user.role,
          userRole: user.role,
          action: 'GOOGLE_LOGIN_SUCCESS',
          description: `User ${user.name} logged in via Google OAuth.`,
          details: `User ${user.name} logged in via Google OAuth.`,
        });
      } catch {
        // Non-fatal
      }

      return successResponse(res, 200, 'Google authentication successful.', {
        isNewUser: false,
        isProfileComplete: true,
        user: user.toJSON(),
        organization,
        accessToken,
      });
    }

    // User is completely new: Issue a secure temporary token to complete profile
    const tempToken = jwt.sign(
      { googleId, email, name, picture },
      getJwtAccessSecret(),
      { expiresIn: '30m' }
    );

    return successResponse(res, 200, 'Google verified. Please complete your SmartQ profile.', {
      isNewUser: true,
      isProfileComplete: false,
      googleProfile: {
        name,
        email,
        picture,
        googleId,
      },
      tempToken,
    });
  } catch (error) {
    next(error);
  }
};

export const completeProfile = async (req, res, next) => {
  try {
    const { tempToken, phone, role, organizationName, category, address, city } = req.body || {};

    if (!tempToken) {
      return errorResponse(res, 400, 'Profile completion token is required.');
    }

    // Verify temp token
    let decoded;
    try {
      decoded = jwt.verify(tempToken, getJwtAccessSecret());
    } catch {
      return errorResponse(res, 401, 'Profile completion session has expired. Please sign in with Google again.');
    }

    const { googleId, email, name, picture } = decoded;
    if (!email) {
      return errorResponse(res, 400, 'Invalid Google profile payload.');
    }

    if (!phone || !phone.trim()) {
      return errorResponse(res, 400, 'Phone number is required to complete your profile.');
    }

    // Default to Customer role; allow Org Admin only if explicitly chosen (never super_admin or staff)
    const selectedRole = role === ROLES.ORG_ADMIN ? ROLES.ORG_ADMIN : ROLES.CUSTOMER;

    let user = await User.findOne({ email });
    const assignedUserId = user ? user._id : new mongoose.Types.ObjectId();

    let organization = null;
    let organizationId = null;

    if (selectedRole === ROLES.ORG_ADMIN) {
      const strAddress = typeof address === 'string' ? address : address?.street || '';
      const strCity = city || (typeof address === 'object' ? address?.city || '' : '') || '';
      const org = new Organization({
        name: organizationName || `${name}'s Facility`,
        category: category || 'General Services',
        email,
        phone: phone.trim(),
        status: ORG_STATUS.PENDING,
        address: strAddress,
        city: strCity,
        adminId: assignedUserId,
      });
      await org.save();
      organization = org;
      organizationId = org._id;
    }

    if (user) {
      user.name = req.body.name ? req.body.name.trim() : user.name || name;
      user.phone = phone.trim();
      user.googleId = googleId;
      user.profilePicture = picture || user.profilePicture;
      user.isEmailVerified = true;
      user.isProfileComplete = true;
      if (organizationId) user.organizationId = organizationId;
      await user.save();
    } else {
      user = new User({
        _id: assignedUserId,
        name: req.body.name ? req.body.name.trim() : name,
        email,
        phone: phone.trim(),
        googleId,
        profilePicture: picture || '',
        authProvider: 'google',
        role: selectedRole,
        status: 'active',
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId,
      });
      await user.save({ validateBeforeSave: false });
    }

    if (organization) {
      await getOrCreateSubscription(organization._id);
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setCookieToken(res, refreshToken);

    try {
      await ActivityLog.create({
        actorId: user._id,
        userId: user._id,
        organizationId,
        actorName: user.name,
        actorRole: user.role,
        userRole: user.role,
        action: 'GOOGLE_REGISTER_COMPLETED',
        description: `Google profile completed and account registered for ${user.name} (${email}).`,
        details: `Google profile completed for ${user.name}.`,
      });
    } catch {
      // Non-fatal
    }

    return successResponse(res, 201, 'Profile completed successfully!', {
      user: user.toJSON(),
      organization,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

/* ==========================================================================
   4. FORGOT PASSWORD WORKFLOW WITH REAL EMAIL OTP
   ========================================================================== */

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email) {
      return errorResponse(res, 400, 'Email address is required.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select('+password');

    if (!user) {
      // Don't expose whether email exists for privacy
      return successResponse(
        res,
        200,
        'If an account exists with this email, a password reset code has been sent.',
        { email: cleanEmail }
      );
    }

    if (user.authProvider === 'google' && !user.password) {
      return errorResponse(
        res,
        400,
        'This account was registered using Google Sign In. Please use "Continue with Google" to log in.'
      );
    }

    // Generate secure 6-digit OTP
    const rawOtp = generateNumericOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    const resendAfter = new Date(now.getTime() + 60 * 1000);

    await OtpVerification.deleteMany({ email: cleanEmail, purpose: 'password_reset' });

    await OtpVerification.create({
      email: cleanEmail,
      otpHash,
      purpose: 'password_reset',
      payload: { userId: user._id },
      attempts: 0,
      maxAttempts: 5,
      resendAfter,
      expiresAt,
    });

    // Send Real OTP
    await dispatchAuthOtpEmail(cleanEmail, rawOtp, 'password_reset');

    return successResponse(res, 200, 'Password reset code sent to your registered email.', {
      email: cleanEmail,
      purpose: 'password_reset',
    });
  } catch (error) {
    return handleAuthEmailError(res, next, error);
  }
};

export const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) {
      return errorResponse(res, 400, 'Email and verification code are required.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const record = await OtpVerification.findOne({
      email: cleanEmail,
      purpose: 'password_reset',
    });

    if (!record) {
      return errorResponse(
        res,
        400,
        'Reset code expired or not requested. Please request a new password reset.'
      );
    }

    if (new Date() > record.expiresAt) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 400, 'Reset code has expired. Please request a new one.');
    }

    if (record.attempts >= record.maxAttempts) {
      await OtpVerification.deleteOne({ _id: record._id });
      return errorResponse(res, 429, 'Too many invalid attempts. Please request a new reset code.');
    }

    const isValid = await bcrypt.compare(String(otp).trim(), record.otpHash);
    if (!isValid) {
      record.attempts += 1;
      await record.save();
      const remaining = record.maxAttempts - record.attempts;
      return errorResponse(
        res,
        400,
        `Invalid reset code. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'Code invalidated.'}`
      );
    }

    // OTP verified! Issue a short-lived reset token (valid for 10 minutes)
    const resetToken = jwt.sign(
      { email: cleanEmail, purpose: 'password_reset_authorized' },
      getJwtAccessSecret(),
      { expiresIn: '10m' }
    );

    await OtpVerification.deleteOne({ _id: record._id });

    return successResponse(res, 200, 'Code verified. You can now set your new password.', {
      resetToken,
      email: cleanEmail,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, newPassword } = req.body || {};
    if (!email || !resetToken || !newPassword) {
      return errorResponse(res, 400, 'Email, reset token, and new password are required.');
    }

    if (newPassword.length < 6) {
      return errorResponse(res, 400, 'Password must be at least 6 characters long.');
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, getJwtAccessSecret());
    } catch {
      return errorResponse(res, 401, 'Password reset session has expired. Please request a new reset code.');
    }

    const cleanEmail = email.trim().toLowerCase();
    if (decoded.email !== cleanEmail || decoded.purpose !== 'password_reset_authorized') {
      return errorResponse(res, 400, 'Invalid or mismatched reset token.');
    }

    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user) {
      return errorResponse(res, 404, 'User account not found.');
    }

    // Update password (pre-save hook will hash it with bcrypt)
    user.password = newPassword;
    if (user.authProvider === 'google' && !user.password) {
      user.authProvider = 'local';
    }
    await user.save();

    try {
      await ActivityLog.create({
        actorId: user._id,
        userId: user._id,
        organizationId: user.organizationId,
        actorName: user.name,
        actorRole: user.role,
        userRole: user.role,
        action: 'PASSWORD_RESET_SUCCESS',
        description: `Password was reset successfully for ${user.email}.`,
        details: `Password reset completed for ${user.email}.`,
      });
    } catch {
      // Non-fatal
    }

    return successResponse(res, 200, 'Password reset successfully. Please log in with your new password.');
  } catch (error) {
    next(error);
  }
};

/* ==========================================================================
   5. RESEND OTP WITH 60-SECOND COOLDOWN
   ========================================================================== */

export const resendOtp = async (req, res, next) => {
  try {
    const { email, purpose } = req.body || {};
    if (!email || !purpose) {
      return errorResponse(res, 400, 'Email and purpose are required.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await OtpVerification.findOne({ email: cleanEmail, purpose });

    if (!existing) {
      return errorResponse(
        res,
        400,
        'No active verification session found. Please initiate the request again.'
      );
    }

    const now = new Date();
    if (existing.resendAfter && now < existing.resendAfter) {
      const remainingSeconds = Math.ceil((existing.resendAfter.getTime() - now.getTime()) / 1000);
      return errorResponse(
        res,
        429,
        `Please wait ${remainingSeconds} second(s) before requesting another code.`
      );
    }

    const rawOtp = generateNumericOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);

    existing.otpHash = otpHash;
    existing.attempts = 0;
    existing.resendAfter = new Date(now.getTime() + 60 * 1000);
    existing.expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    await existing.save();

    await dispatchAuthOtpEmail(cleanEmail, rawOtp, purpose, { cleanupOnFailure: false });

    return successResponse(res, 200, 'A new verification code has been sent to your email.');
  } catch (error) {
    return handleAuthEmailError(res, next, error);
  }
};

/* ==========================================================================
   6. PLATFORM INITIALIZATION & SESSION MANAGEMENT
   ========================================================================== */

export const checkSuperAdmin = async (req, res, next) => {
  try {
    const count = await User.countDocuments({ role: ROLES.SUPER_ADMIN });
    return successResponse(res, 200, 'Super admin status checked', {
      hasSuperAdmin: count > 0,
    });
  } catch (error) {
    next(error);
  }
};

export const initializeSuperAdmin = async (req, res, next) => {
  try {
    // 1. Ensure initial Super Admin bootstrap can only run once
    const existingSuperAdmin = await User.exists({ role: ROLES.SUPER_ADMIN });
    if (existingSuperAdmin) {
      return errorResponse(
        res,
        403,
        'A Super Admin account already exists on this platform. Please log in with your credentials.'
      );
    }

    const { name, email, phone, password } = req.body || {};

    // 2. Validate email and password strictly
    if (!email || typeof email !== 'string' || !email.trim()) {
      return errorResponse(res, 400, 'A valid email address is required.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return errorResponse(res, 400, 'Please enter a valid email address format.');
    }

    if (!password || typeof password !== 'string') {
      return errorResponse(res, 400, 'Password is required.');
    }

    if (password.length < 6) {
      return errorResponse(res, 400, 'Password must be at least 6 characters long.');
    }

    if (password.length > 128) {
      return errorResponse(res, 400, 'Password must not exceed 128 characters.');
    }

    // 3. Prevent duplicate email registration or privilege escalation from existing accounts
    const existingEmailUser = await User.findOne({ email: cleanEmail });
    if (existingEmailUser) {
      return errorResponse(res, 409, 'An account with this email address already exists.');
    }

    const displayName =
      name && typeof name === 'string' && name.trim() ? name.trim() : 'Super Administrator';

    // 4. Persist Super Admin account (User pre-save hook hashes password via bcrypt)
    const user = new User({
      name: displayName,
      email: cleanEmail,
      phone: phone && typeof phone === 'string' ? phone.trim() : '',
      password,
      role: ROLES.SUPER_ADMIN,
      status: 'active',
      isEmailVerified: true,
      isProfileComplete: true,
      lastLogin: new Date(),
    });

    try {
      await user.save();
    } catch (saveErr) {
      if (saveErr.code === 11000) {
        if (saveErr.keyPattern?.role) {
          return errorResponse(
            res,
            403,
            'A Super Admin account has already been initialized by another request.'
          );
        }
        return errorResponse(res, 409, 'An account with this email address already exists.');
      }
      throw saveErr;
    }

    // 5. Mark platform initialized
    await PlatformSettings.findOneAndUpdate(
      {},
      {
        $set: {
          superAdminInitialized: true,
          configuredAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    // 6. Audit activity log (non-fatal if logging encounters an issue)
    try {
      await ActivityLog.create({
        actorId: user._id,
        userId: user._id,
        actorName: user.name,
        actorRole: ROLES.SUPER_ADMIN,
        userRole: ROLES.SUPER_ADMIN,
        action: 'INITIALIZE_SUPER_ADMIN',
        description: `Initial Super Admin account configured for ${user.email}.`,
        details: `Initial Super Admin bootstrap completed for ${user.email}.`,
      });
    } catch (logErr) {
      console.warn('[AuthController] Super Admin audit log note:', logErr.message);
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setCookieToken(res, refreshToken);

    return successResponse(res, 201, 'Super Admin initialized successfully.', {
      user: user.toJSON(),
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const token =
      req.cookies?.smartq_refresh_token ||
      req.body?.refreshToken ||
      req.headers['x-refresh-token'];

    if (!token) {
      return errorResponse(res, 401, 'Refresh token required.');
    }

    const decoded = jwt.verify(token, getJwtRefreshSecret());

    const user = await User.findById(decoded.id);
    if (!user || user.status === 'suspended') {
      return errorResponse(res, 401, 'Invalid refresh token.');
    }

    const tokens = generateTokens(user);
    setCookieToken(res, tokens.refreshToken);

    return successResponse(res, 200, 'Token refreshed successfully.', {
      accessToken: tokens.accessToken,
      user: user.toJSON(),
    });
  } catch {
    return errorResponse(res, 401, 'Invalid or expired refresh token.');
  }
};

export const logout = async (req, res, next) => {
  try {
    const cookieOpts = getRefreshCookieOptions();
    res.clearCookie('smartq_refresh_token', {
      httpOnly: cookieOpts.httpOnly,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
    });
    return successResponse(res, 200, 'Logged out successfully.');
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    let organization = null;
    if (user.organizationId) {
      organization = await Organization.findById(user.organizationId);
    }
    return successResponse(res, 200, 'Profile retrieved', {
      user,
      organization,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body || {};
    const user = await User.findById(req.user._id);

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (avatar !== undefined) user.avatar = avatar;

    await user.save();

    return successResponse(res, 200, 'Profile updated successfully.', { user });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return errorResponse(res, 400, 'Current and new passwords are required.');
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return errorResponse(res, 404, 'User not found.');
    }

    if (!user.password) {
      return errorResponse(
        res,
        400,
        'Your account was registered via Google Sign-In and does not have a local password. Please use Forgot Password to set a password.'
      );
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 400, 'Current password is incorrect.');
    }

    user.password = newPassword;
    await user.save();

    return successResponse(res, 200, 'Password updated successfully.');
  } catch (error) {
    next(error);
  }
};
