import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { forgotPassword, verifyResetOtp, resetPassword, resendOtp } = useAuth();

  // Steps: 'identify' | 'otp' | 'new_password' | 'success'
  const [step, setStep] = useState('identify');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Timer countdown for resend cooldown
  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  // STEP 1: Identify Account & Dispatch Email OTP
  const handleIdentify = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword(cleanEmail);
      setStep('otp');
      setCooldown(60);
      setInfoMessage(
        res?.message || `A 6-digit password reset code has been sent to ${cleanEmail}.`
      );
    } catch (err) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          'Failed to send password reset code. Please ensure your email is correct.'
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify Reset OTP & Receive Reset Token
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      const res = await verifyResetOtp({
        email: email.trim().toLowerCase(),
        otp: otpCode,
      });

      if (res?.resetToken) {
        setResetToken(res.resetToken);
        setStep('new_password');
        setInfoMessage('Code verified. Please set your new secure password.');
      } else {
        setError('Verification succeeded but reset token was not received.');
      }
    } catch (err) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          'Invalid or expired verification code. Please try again or request a new code.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP Action
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError('');
    setInfoMessage('');

    try {
      setResending(true);
      const res = await resendOtp({
        email: email.trim().toLowerCase(),
        purpose: 'password_reset',
      });
      setCooldown(60);
      setInfoMessage(res?.message || 'A fresh verification code has been emailed to you.');
    } catch (err) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          'Unable to resend verification code right now. Please wait before trying again.'
      );
    } finally {
      setResending(false);
    }
  };

  // STEP 3: Submit New Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    try {
      setLoading(true);
      await resetPassword({
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword,
      });

      setStep('success');
    } catch (err) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          'Failed to update password. Your reset session may have expired. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full w-full flex flex-col items-center p-3 sm:p-4 md:p-6 bg-surface-ivory">
      <div className="w-full max-w-[420px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 animate-in fade-in duration-150">
        {step !== 'success' && (
          <div className="flex items-center justify-between pb-3 border-b border-outline/70">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-label font-medium text-on-surface-muted hover:text-primary transition-colors cursor-pointer py-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Login</span>
            </Link>

            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-lavender text-primary text-xs font-label font-semibold">
              <KeyRound className="w-3.5 h-3.5" />
              <span>
                {step === 'identify' && 'Recovery'}
                {step === 'otp' && 'Verify Code'}
                {step === 'new_password' && 'New Password'}
              </span>
            </div>
          </div>
        )}

        {/* STEP 1: IDENTIFY */}
        {step === 'identify' && (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                Forgot Password?
              </h1>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted">
                Enter your registered email address. We'll send you a secure verification code to reset your password.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs sm:text-body-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleIdentify} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs sm:text-sm text-on-surface font-medium">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-sm sm:text-base text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 sm:h-12 rounded-xl bg-primary text-on-primary font-label text-sm sm:text-base font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Sending Code...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}

        {/* STEP 2: VERIFY OTP */}
        {step === 'otp' && (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                Enter Verification Code
              </h1>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted">
                Enter the 6-digit code sent to <strong className="text-primary">{email}</strong>
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs sm:text-body-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-xs sm:text-body-sm flex items-start gap-2">
                <KeyRound className="w-4 h-4 shrink-0 text-primary mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-xs sm:text-sm text-on-surface font-semibold text-center">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="• • • • • •"
                  className="w-full h-14 text-center tracking-[12px] font-mono text-2xl font-bold rounded-xl border-2 border-outline bg-surface-white text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
                <span className="text-[11px] text-center text-on-surface-muted font-body">
                  Code expires in 5 minutes.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="w-full h-11 sm:h-12 rounded-xl bg-primary text-on-primary font-label text-sm sm:text-base font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <span>Verify Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Resend Cooldown Section */}
              <div className="text-center pt-2">
                {cooldown > 0 ? (
                  <span className="text-xs text-on-surface-muted font-body">
                    Resend code in <strong className="text-primary">{cooldown}s</strong>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending}
                    className="inline-flex items-center gap-1.5 text-xs font-label font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                    <span>{resending ? 'Sending...' : 'Resend Code'}</span>
                  </button>
                )}
              </div>
            </form>
          </>
        )}

        {/* STEP 3: CREATE NEW PASSWORD */}
        {step === 'new_password' && (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                Create New Password
              </h1>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted">
                Choose a strong password for <span className="font-semibold text-primary">{email}</span>.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs sm:text-body-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-xs sm:text-body-sm flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 text-primary mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs sm:text-sm text-on-surface font-medium">
                  New Password (Min. 6 chars)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full h-11 px-3.5 pr-10 rounded-lg border border-outline bg-surface-white font-body text-sm sm:text-base text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface p-0.5 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-xs sm:text-sm text-on-surface font-medium">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full h-11 px-3.5 pr-10 rounded-lg border border-outline bg-surface-white font-body text-sm sm:text-base text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface p-0.5 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 sm:h-12 rounded-xl bg-primary text-on-primary font-label text-sm sm:text-base font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Reset Password</span>
                )}
              </button>
            </form>
          </>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 'success' && (
          <div className="flex flex-col items-center text-center gap-4 py-2">
            <div className="w-14 h-14 rounded-full bg-success-tint text-success flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
                Password Reset Successfully
              </h1>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted max-w-sm">
                Your account password has been updated securely. You can now login with your new credentials.
              </p>
            </div>

            <Link
              to="/login"
              className="w-full h-11 sm:h-12 rounded-xl bg-primary text-on-primary font-label text-sm sm:text-base font-semibold hover:bg-primary-hover shadow-sm transition-colors flex items-center justify-center"
            >
              Go to Login
            </Link>
          </div>
        )}

        {step !== 'success' && (
          <div className="text-center font-body text-xs sm:text-body-sm text-on-surface-muted pt-3 border-t border-outline/70">
            Remember your password?{' '}
            <Link to="/login" className="font-label text-primary hover:text-primary-hover font-semibold">
              Login here
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
