import { Router } from 'express';
import {
  checkSuperAdmin,
  initializeSuperAdmin,
  register,
  verifyRegistrationOtp,
  login,
  verifyLoginOtp,
  getGoogleClientId,
  googleAuth,
  completeProfile,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  resendOtp,
  refreshToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Platform setup
router.get('/super-admin/check', checkSuperAdmin);
router.get('/check-super-admin', checkSuperAdmin);
router.post('/super-admin/setup', initializeSuperAdmin);

// Registration with Real Email OTP
router.post('/register', register);
router.post('/signup', register);
router.post('/verify-registration-otp', verifyRegistrationOtp);

// Login with Two-Factor Real Email OTP
router.post('/login', login);
router.post('/signin', login);
router.post('/verify-login-otp', verifyLoginOtp);

// Google OAuth 2.0
router.get('/google/client-id', getGoogleClientId);
router.post('/google', googleAuth);
router.post('/complete-profile', completeProfile);

// Password Reset with Real Email OTP
router.post('/forgot-password', forgotPassword);
router.post('/verify-reset-otp', verifyResetOtp);
router.post('/reset-password', resetPassword);

// OTP Resend
router.post('/resend-otp', resendOtp);

// Session & Profile
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, updateProfile);
router.post('/change-password', authenticate, changePassword);

export default router;
