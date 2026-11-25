import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  Building2,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  RotateCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import GoogleAuthButton from '../../components/common/GoogleAuthButton';

export default function Register() {
  const { register, verifyRegistrationOtp, googleAuth, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const initialType = queryParams.get('type') || null;

  const [selectedType, setSelectedType] = useState(initialType);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    orgName: '',
    category: 'Healthcare',
    address: '',
    city: '',
    regNumber: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Verification States
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [pendingRole, setPendingRole] = useState('customer');

  // Organization Submission state
  const [orgSubmitted, setOrgSubmitted] = useState(false);
  const [registeredOrgData, setRegisteredOrgData] = useState(null);

  const categories = [
    'Healthcare',
    'Banking & Finance',
    'Public Services & Government',
    'Electronics & IT Support',
    'Education & Academics',
    'Food & Hospitality',
    'Other Facility',
  ];

  // Resend OTP Cooldown Timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  // Submit Customer Registration -> Dispatches Real Email OTP
  const handleCustomerSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    try {
      setLoading(true);
      const cleanEmail = formData.email.trim().toLowerCase();
      await register({
        name: formData.name.trim(),
        email: cleanEmail,
        phone: formData.phone.trim(),
        password: formData.password,
        role: 'customer',
      });

      setOtpEmail(cleanEmail);
      setPendingRole('customer');
      setIsVerifyingOtp(true);
      setCooldown(60);
      setInfoMessage(`A 6-digit verification code has been sent to ${cleanEmail}.`);
    } catch (err) {
      setError(err.message || 'Customer registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // Submit Organization Registration -> Dispatches Real Email OTP
  const handleOrgSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (
      !formData.orgName.trim() ||
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.password
    ) {
      setError('Please fill in all required organization fields.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    try {
      setLoading(true);
      const cleanEmail = formData.email.trim().toLowerCase();
      await register({
        name: formData.name.trim(),
        email: cleanEmail,
        phone: formData.phone.trim(),
        password: formData.password,
        role: 'org_admin',
        organizationName: formData.orgName.trim(),
        category: formData.category,
        address: formData.address.trim(),
        city: formData.city.trim(),
        registrationNumber: formData.regNumber.trim(),
      });

      setRegisteredOrgData({
        orgName: formData.orgName.trim(),
        category: formData.category,
        contactName: formData.name.trim(),
        email: cleanEmail,
        phone: formData.phone.trim(),
        address: formData.address.trim(),
      });

      setOtpEmail(cleanEmail);
      setPendingRole('org_admin');
      setIsVerifyingOtp(true);
      setCooldown(60);
      setInfoMessage(`A 6-digit verification code has been sent to ${cleanEmail}.`);
    } catch (err) {
      setError(err.message || 'Organization registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // Confirm OTP -> Creates permanent MongoDB Account
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      await verifyRegistrationOtp({
        email: otpEmail,
        otp: otpCode.trim(),
      });

      if (pendingRole === 'org_admin') {
        navigate('/org-admin/dashboard');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError('');
    setInfoMessage('');

    try {
      setResending(true);
      await resendOtp({ email: otpEmail, purpose: 'registration' });
      setCooldown(60);
      setInfoMessage('A new verification code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend code. Please wait.');
    } finally {
      setResending(false);
    }
  };

  // Google OAuth Handlers
  const handleGoogleSuccess = async (credential) => {
    setError('');
    try {
      setLoading(true);
      const result = await googleAuth(credential);

      if (result.isProfileComplete && result.sessionUser) {
        navigate('/customer/dashboard');
      } else {
        navigate('/complete-profile', {
          state: {
            googleProfile: result.googleProfile,
            tempToken: result.tempToken,
          },
        });
      }
    } catch (err) {
      setError(err.message || 'Google registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = (errMsg) => {
    setError(errMsg || 'Google registration was cancelled.');
  };

  return (
    <div className="min-h-full w-full flex flex-col items-center p-3 sm:p-4 md:p-6 bg-surface-ivory">
      {/* VIEW A: OTP VERIFICATION VIEW */}
      {isVerifyingOtp ? (
        <div className="w-full max-w-[420px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 sm:pb-2.5 border-b border-outline/70">
            <button
              type="button"
              onClick={() => {
                setIsVerifyingOtp(false);
                setError('');
                setInfoMessage('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-label font-medium text-on-surface-muted hover:text-primary transition-colors cursor-pointer py-0.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Form</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary text-xs font-label font-semibold">
              <KeyRound className="w-3 h-3" />
              <span>Email Verification</span>
            </div>
          </div>

          <div className="flex flex-col gap-0.5 text-center">
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Verify Your Email
            </h1>
            <p className="font-body text-xs text-on-surface-muted">
              Enter the 6-digit code sent to <strong className="text-primary">{otpEmail}</strong>
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-danger mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-2.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-xs flex items-start gap-2">
              <KeyRound className="w-3.5 h-3.5 shrink-0 text-primary mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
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
                className="w-full h-12 text-center tracking-[10px] font-mono text-xl font-bold rounded-xl border-2 border-outline bg-surface-white text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
              <span className="text-[10px] text-center text-on-surface-muted font-body">
                Verification code expires in 5 minutes.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              className="w-full h-11 rounded-xl bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify & Create Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              {cooldown > 0 ? (
                <span className="text-xs text-on-surface-muted font-body">
                  Resend code in <strong className="text-primary">{cooldown}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 text-xs font-label font-semibold text-primary hover:text-primary-hover cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>Resend Verification Code</span>
                </button>
              )}
            </div>
          </form>
        </div>
      ) : !selectedType ? (
        /* STEP 1: ACCOUNT TYPE SELECTION */
        <div className="w-full max-w-[540px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 sm:gap-4 animate-in fade-in duration-150">
          <div className="text-center flex flex-col items-center gap-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-surface-lavender text-primary flex items-center justify-center mb-0.5">
              <span className="material-symbols-outlined text-[20px] sm:text-[22px]">person_add</span>
            </div>
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Join SmartQ
            </h1>
            <p className="font-body text-xs sm:text-sm text-on-surface-muted">
              Select your account type to create an account.
            </p>
          </div>

          {/* 2 Account Type Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {/* Card 1: Customer Registration */}
            <button
              type="button"
              onClick={() => {
                setSelectedType('customer');
                setError('');
              }}
              className="p-3.5 sm:p-4 rounded-xl border border-outline bg-surface-white hover:border-primary hover:bg-surface-lavender/25 text-left transition-all duration-150 flex flex-col justify-between gap-2.5 group cursor-pointer shadow-xs hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]"
            >
              <div className="flex items-start justify-between">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-surface-lavender text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-150">
                  <User className="w-5 h-5" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-on-surface-muted group-hover:text-primary group-hover:translate-x-1 transition-all mt-1" />
              </div>

              <div>
                <h2 className="font-title text-sm sm:text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                  Customer Registration
                </h2>
                <p className="font-body text-xs text-on-surface-muted mt-0.5 leading-snug">
                  Create an account to discover services and book digital tokens.
                </p>
              </div>

              <span className="inline-flex items-center text-[10px] sm:text-[11px] font-label font-semibold text-primary">
                <span>Register as Citizen</span>
                <span className="material-symbols-outlined text-[13px] ml-1">arrow_forward</span>
              </span>
            </button>

            {/* Card 2: Organization Registration */}
            <button
              type="button"
              onClick={() => {
                setSelectedType('organization');
                setError('');
              }}
              className="p-3.5 sm:p-4 rounded-xl border border-outline bg-surface-white hover:border-primary hover:bg-surface-lavender/25 text-left transition-all duration-150 flex flex-col justify-between gap-2.5 group cursor-pointer shadow-xs hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]"
            >
              <div className="flex items-start justify-between">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-surface-lavender text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-150">
                  <Building2 className="w-5 h-5" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-on-surface-muted group-hover:text-primary group-hover:translate-x-1 transition-all mt-1" />
              </div>

              <div>
                <h2 className="font-title text-sm sm:text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                  Organization Registration
                </h2>
                <p className="font-body text-xs text-on-surface-muted mt-0.5 leading-snug">
                  Register your organization to manage queues, branches and staff.
                </p>
              </div>

              <span className="inline-flex items-center text-[10px] sm:text-[11px] font-label font-semibold text-primary">
                <span>Register Enterprise</span>
                <span className="material-symbols-outlined text-[13px] ml-1">arrow_forward</span>
              </span>
            </button>
          </div>

          {/* Explanatory Policy Notice */}
          <div className="p-2.5 bg-surface-ivory rounded-lg border border-outline/70 text-[11px] text-on-surface-muted leading-relaxed">
            <span className="font-semibold text-on-surface">Platform Account Policy:</span> Staff accounts are created directly by their Organization Admin. Super Admin accounts are managed at the platform root level.
          </div>

          {/* Login Link */}
          <div className="text-center font-body text-xs sm:text-sm text-on-surface-muted pt-2 sm:pt-2.5 border-t border-outline/70">
            Already have an account?{' '}
            <Link to="/login" className="font-label text-primary hover:text-primary-hover font-semibold">
              Login here
            </Link>
          </div>
        </div>
      ) : selectedType === 'customer' ? (
        /* STEP 2A: CUSTOMER REGISTRATION FORM */
        <div className="w-full max-w-[460px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col gap-2.5 sm:gap-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-outline/70">
            <button
              type="button"
              onClick={() => {
                setSelectedType(null);
                setError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-label font-medium text-on-surface-muted hover:text-primary transition-colors cursor-pointer py-0.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary text-xs font-label font-semibold">
              <User className="w-3 h-3" />
              <span>Customer</span>
            </div>
          </div>

          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Create Customer Account
            </h1>
            <p className="font-body text-xs text-on-surface-muted">
              Join SmartQ to book digital tokens and skip physical queues.
            </p>
          </div>

          {/* Google Quick Button */}
          <GoogleAuthButton
            text="Continue with Google"
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            disabled={loading}
          />

          <div className="flex items-center gap-2.5 my-0.5">
            <div className="flex-1 h-px bg-outline"></div>
            <span className="text-[10px] font-label uppercase text-on-surface-muted font-medium tracking-wider">
              Or with email
            </span>
            <div className="flex-1 h-px bg-outline"></div>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-danger mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleCustomerSubmit} className="flex flex-col gap-2.5">
            {/* Full Name */}
            <div className="flex flex-col gap-0.5">
              <label className="font-label text-xs text-on-surface font-medium">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. John Doe"
                className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>

            {/* Email & Phone in 2-column grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@example.com"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Password & Confirm in 2-column grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Min 6 chars"
                    className="w-full h-10 sm:h-11 pl-3 pr-9 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 w-9 flex items-center justify-center text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Confirm Password *</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Agreement Checkbox */}
            <div className="flex items-start gap-1.5 pt-0.5">
              <input
                type="checkbox"
                id="agree-customer"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 rounded text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="agree-customer" className="font-body text-[11px] text-on-surface-muted select-none cursor-pointer leading-tight">
                I agree to the{' '}
                <Link to="/about" className="text-primary hover:underline font-medium">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/about" className="text-primary hover:underline font-medium">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Sending Verification Code...</span>
                </>
              ) : (
                <span>Continue & Verify Email</span>
              )}
            </button>
          </form>

          <div className="text-center font-body text-xs text-on-surface-muted pt-2 border-t border-outline/70">
            Already have an account?{' '}
            <Link to="/login?role=customer" className="font-label text-primary hover:text-primary-hover font-semibold">
              Login here
            </Link>
          </div>
        </div>
      ) : orgSubmitted ? (
        /* STEP 2B (COMPLETED): ORGANIZATION SUBMISSION SUCCESS SCREEN */
        <div className="w-full max-w-[480px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 animate-in fade-in duration-150">
          <div className="flex flex-col items-center text-center gap-2.5">
            <div className="w-12 h-12 rounded-full bg-success-tint text-success flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="flex flex-col gap-0.5">
              <div className="inline-flex items-center gap-1.5 self-center px-2.5 py-0.5 rounded-full bg-warning-tint text-warning text-[11px] font-semibold mb-0.5">
                <Clock className="w-3 h-3" />
                <span>Pending Approval</span>
              </div>
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
                Registration Submitted!
              </h1>
              <p className="font-body text-xs text-on-surface-muted max-w-sm">
                Your email has been verified and your organization registration is submitted for review.
              </p>
            </div>

            {registeredOrgData && (
              <div className="w-full text-left p-3 bg-surface-ivory rounded-xl border border-outline/70 text-xs font-body flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span className="text-on-surface-muted">Organization:</span>
                  <span className="font-semibold text-on-surface">{registeredOrgData.orgName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-muted">Category:</span>
                  <span className="font-medium text-on-surface">{registeredOrgData.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-muted">Admin Contact:</span>
                  <span className="font-medium text-on-surface">{registeredOrgData.contactName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-muted">Official Email:</span>
                  <span className="font-medium text-on-surface">{registeredOrgData.email}</span>
                </div>
              </div>
            )}

            <div className="p-3 bg-primary-tint border border-primary/30 rounded-xl text-xs text-on-surface text-left flex items-start gap-2">
              <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Approval Required:</strong> A Super Admin must approve your organization before you can log in to configure branches, counters, staff, and services.
              </span>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              <Link
                to="/"
                className="inline-flex items-center justify-center h-11 rounded-lg border border-outline bg-surface-white font-label text-xs sm:text-sm text-on-surface hover:bg-surface-ivory transition-colors"
              >
                Return to Home
              </Link>
              <Link
                to="/login?role=org_admin"
                className="inline-flex items-center justify-center h-11 rounded-lg bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors"
              >
                Go to Login
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* STEP 2C: ORGANIZATION REGISTRATION FORM */
        <div className="w-full max-w-[540px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col gap-2.5 sm:gap-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-outline/70">
            <button
              type="button"
              onClick={() => {
                setSelectedType(null);
                setError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-label font-medium text-on-surface-muted hover:text-primary transition-colors cursor-pointer py-0.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary text-xs font-label font-semibold">
              <Building2 className="w-3 h-3" />
              <span>Organization</span>
            </div>
          </div>

          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Register Your Organization
            </h1>
            <p className="font-body text-xs text-on-surface-muted">
              Register your organization to manage queues and branches.
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-danger mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleOrgSubmit} className="flex flex-col gap-2.5">
            {/* Org Name & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Organization Name *</label>
                <input
                  type="text"
                  required
                  value={formData.orgName}
                  onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
                  placeholder="e.g. City General Hospital"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Organization Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Contact Person Name & Official Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Contact Person Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Admin Name"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Official Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="admin@hospital.org"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Phone & Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 00000"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Address *</label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="City, State"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Password & Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Min 6 characters"
                    className="w-full h-10 sm:h-11 pl-3 pr-9 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 w-9 flex items-center justify-center text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-xs text-on-surface font-medium">Confirm Password *</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Agreement Checkbox */}
            <div className="flex items-start gap-1.5 pt-0.5">
              <input
                type="checkbox"
                id="agree-org"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 rounded text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="agree-org" className="font-body text-[11px] text-on-surface-muted select-none cursor-pointer leading-tight">
                I agree to the{' '}
                <Link to="/about" className="text-primary hover:underline font-medium">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/about" className="text-primary hover:underline font-medium">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Submitting Registration...</span>
                </>
              ) : (
                <span>Submit Organization Application</span>
              )}
            </button>
          </form>

          <div className="text-center font-body text-xs text-on-surface-muted pt-2 border-t border-outline/70">
            Already have an account?{' '}
            <Link to="/login?role=org_admin" className="font-label text-primary hover:text-primary-hover font-semibold">
              Login here
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
