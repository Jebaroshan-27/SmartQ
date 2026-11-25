import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  Users,
  Building2,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  RotateCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import GoogleAuthButton from '../../components/common/GoogleAuthButton';

export default function Login() {
  const {
    login,
    verifyLoginOtp,
    googleAuth,
    resendOtp,
    hasSuperAdmin,
    superAdminChecked,
    initializeSuperAdmin,
    refreshSuperAdminStatus,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const initialRole = queryParams.get('role') || location.state?.role || null;

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [adminName, setAdminName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Two-Factor Real Email OTP State
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const isFirstTimeSuperAdminSetup =
    selectedRole === 'super_admin' && superAdminChecked && !hasSuperAdmin;

  useEffect(() => {
    if (location.state?.role) {
      setSelectedRole(location.state.role);
    }
  }, [location.state]);

  useEffect(() => {
    if (selectedRole === 'super_admin') {
      refreshSuperAdminStatus();
    }
  }, [selectedRole, refreshSuperAdminStatus]);

  // Resend OTP Cooldown Timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const roles = [
    {
      id: 'customer',
      title: 'Customer',
      description: 'Book tokens and track your queue live.',
      icon: User,
      badge: 'Citizen Access',
    },
    {
      id: 'staff',
      title: 'Staff',
      description: 'Manage daily queues and customer tokens.',
      icon: Users,
      badge: 'Counter Staff',
    },
    {
      id: 'org_admin',
      title: 'Organization Admin',
      description: 'Manage your organization, branches and staff.',
      icon: Building2,
      badge: 'Org Management',
    },
    {
      id: 'super_admin',
      title: 'Super Admin',
      description: 'Manage the entire SmartQ platform.',
      icon: ShieldCheck,
      badge: 'Platform Root',
    },
  ];

  const getRoleData = (roleId) => roles.find((r) => r.id === roleId);

  const getRoleDisplayName = (roleId) => {
    switch (roleId) {
      case 'super_admin':
        return 'Super Admin';
      case 'org_admin':
        return 'Organization Admin';
      case 'staff':
        return 'Staff';
      case 'customer':
      default:
        return 'Customer';
    }
  };

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    setError('');
    setInfoMessage('');
    setStep('credentials');
  };

  const routeUserAfterAuth = (user) => {
    const returnTo = location.state?.returnTo || location.state?.from?.pathname;
    if (returnTo && !returnTo.includes('/login') && !returnTo.includes('/register')) {
      navigate(returnTo);
      return;
    }

    switch (user.role) {
      case 'super_admin':
        navigate('/super-admin/dashboard');
        break;
      case 'org_admin':
        navigate('/org-admin/dashboard');
        break;
      case 'staff':
        navigate('/staff/dashboard');
        break;
      case 'customer':
      default:
        navigate('/customer/dashboard');
        break;
    }
  };

  // Step 1: Submit Credentials -> First-Time Super Admin Bootstrap OR Login OTP Dispatch
  const handleSubmitCredentials = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!identifier.trim() || !password) {
      setError(
        isFirstTimeSuperAdminSetup
          ? 'Please enter an email address and password to create the Super Admin account.'
          : 'Please enter your email or phone number and password.'
      );
      return;
    }

    try {
      setLoading(true);

      // Handle Initial Super Admin Bootstrap directly on Admin Login page when none exists
      if (isFirstTimeSuperAdminSetup) {
        const cleanEmail = identifier.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanEmail)) {
          setError('Please enter a valid email address for the Super Admin account.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          return;
        }

        const createdAdmin = await initializeSuperAdmin({
          name: adminName.trim() || 'Super Administrator',
          email: cleanEmail,
          password,
        });
        routeUserAfterAuth(createdAdmin);
        return;
      }

      const res = await login(identifier, password);

      if (res?.requireOtp) {
        setOtpEmail(res.email);
        setStep('otp');
        setCooldown(60);
        setInfoMessage(
          `A secure verification code has been sent to ${res.email}. Please check your inbox.`
        );
      } else if (res?.user) {
        if (selectedRole && res.user.role !== selectedRole) {
          setError(
            `Role mismatch: This account is registered as "${getRoleDisplayName(
              res.user.role
            )}", not "${getRoleDisplayName(selectedRole)}".`
          );
          return;
        }
        routeUserAfterAuth(res.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify Login OTP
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
      const sessionUser = await verifyLoginOtp({
        email: otpEmail,
        otp: otpCode.trim(),
      });

      if (selectedRole && sessionUser.role !== selectedRole) {
        setError(
          `Account role mismatch: This account is registered as "${getRoleDisplayName(
            sessionUser.role
          )}", not "${getRoleDisplayName(selectedRole)}". Please log in under the correct role.`
        );
        return;
      }

      routeUserAfterAuth(sessionUser);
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
      await resendOtp({ email: otpEmail, purpose: 'login' });
      setCooldown(60);
      setInfoMessage('A new verification code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend verification code. Please wait.');
    } finally {
      setResending(false);
    }
  };

  // Google OAuth Handlers
  const handleGoogleSuccess = async (credential) => {
    setError('');
    setInfoMessage('');
    try {
      setLoading(true);
      const result = await googleAuth(credential);

      if (result.isProfileComplete && result.sessionUser) {
        if (selectedRole && result.sessionUser.role !== selectedRole) {
          setError(
            `Account role mismatch: Your Google account is registered as "${getRoleDisplayName(
              result.sessionUser.role
            )}".`
          );
          return;
        }
        routeUserAfterAuth(result.sessionUser);
      } else {
        navigate('/complete-profile', {
          state: {
            googleProfile: result.googleProfile,
            tempToken: result.tempToken,
          },
        });
      }
    } catch (err) {
      setError(err.message || 'Google authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = (errMsg) => {
    setError(errMsg || 'Google authentication was cancelled or failed.');
  };

  const activeRoleData = getRoleData(selectedRole);

  return (
    <div className="min-h-full w-full flex flex-col items-center p-3 sm:p-4 md:p-6 bg-surface-ivory">
      {!selectedRole ? (
        /* STEP 1: ROLE / ACCOUNT TYPE SELECTION */
        <div className="w-full max-w-[540px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 sm:gap-4 animate-in fade-in duration-150">
          <div className="text-center flex flex-col items-center gap-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-surface-lavender text-primary flex items-center justify-center mb-0.5">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Welcome Back to SmartQ
            </h1>
            <p className="font-body text-xs sm:text-sm text-on-surface-muted">
              Select your account type to continue.
            </p>
          </div>

          {/* 4 Role Selection Cards in 2x2 Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role.id)}
                  className="p-3 sm:p-3.5 rounded-xl border border-outline bg-surface-white hover:border-primary hover:bg-surface-lavender/25 text-left transition-all duration-150 flex flex-col justify-between gap-2.5 group cursor-pointer shadow-xs hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-9 h-9 rounded-lg bg-surface-lavender text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-150">
                      <Icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-on-surface-muted group-hover:text-primary group-hover:translate-x-1 transition-all mt-1" />
                  </div>

                  <div>
                    <h2 className="font-title text-sm sm:text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {role.title}
                    </h2>
                    <p className="font-body text-xs text-on-surface-muted mt-0.5 leading-snug line-clamp-2">
                      {role.description}
                    </p>
                  </div>

                  <span className="text-[10px] sm:text-[11px] font-label font-semibold text-primary">
                    {role.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Register Link */}
          <div className="text-center font-body text-xs sm:text-sm text-on-surface-muted pt-2.5 sm:pt-3 border-t border-outline/70">
            Don't have an account yet?{' '}
            <Link
              to="/register"
              className="font-label text-primary hover:text-primary-hover font-semibold"
            >
              Register Here
            </Link>
          </div>
        </div>
      ) : (
        /* STEP 2: LOGIN FORM OR OTP VERIFICATION */
        <div className="w-full max-w-[420px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3 sm:gap-3.5 animate-in fade-in duration-150">
          {/* Top Bar with Back option & Active Role Badge */}
          <div className="flex items-center justify-between pb-2 sm:pb-2.5 border-b border-outline/70">
            <button
              type="button"
              onClick={() => {
                if (step === 'otp') {
                  setStep('credentials');
                  setError('');
                } else {
                  setSelectedRole(null);
                  setError('');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-label font-medium text-on-surface-muted hover:text-primary transition-colors cursor-pointer py-0.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{step === 'otp' ? 'Back to Login' : 'Back to Roles'}</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary text-xs font-label font-semibold">
              {activeRoleData && <activeRoleData.icon className="w-3 h-3" />}
              <span>{activeRoleData?.title}</span>
            </div>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              {step === 'otp'
                ? 'Two-Factor Verification'
                : isFirstTimeSuperAdminSetup
                ? 'First-Time Super Admin Setup'
                : 'Welcome Back'}
            </h1>
            <p className="font-body text-xs text-on-surface-muted">
              {step === 'otp'
                ? `Enter the 6-digit code sent to ${otpEmail}`
                : isFirstTimeSuperAdminSetup
                ? 'No Super Admin exists yet. Enter an email and password to create the initial Super Admin account.'
                : `Sign in with your ${activeRoleData?.title} credentials.`}
            </p>
          </div>

          {isFirstTimeSuperAdminSetup && step === 'credentials' && !error && !infoMessage && (
            <div className="p-2.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-xs flex items-start gap-2 animate-in fade-in duration-150">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-primary mt-0.5" />
              <span>Initial Platform Setup: This form will create the one-time Super Admin account in MongoDB Atlas.</span>
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div className="p-2.5 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-danger mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-2.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-xs flex items-start gap-2 animate-in fade-in duration-150">
              <KeyRound className="w-3.5 h-3.5 shrink-0 text-primary mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* VIEW A: CREDENTIALS INPUT */}
          {step === 'credentials' && (
            <>
              {/* Google OAuth Option (Available for Customers) */}
              {selectedRole === 'customer' && (
                <div className="flex flex-col gap-2.5">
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
                </div>
              )}

              <form onSubmit={handleSubmitCredentials} className="flex flex-col gap-2.5 sm:gap-3">
                {isFirstTimeSuperAdminSetup && (
                  <div className="flex flex-col gap-0.5">
                    <label className="font-label text-xs text-on-surface font-medium">
                      Full Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Super Administrator"
                      className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                    />
                  </div>
                )}

                {/* Email / Phone Field */}
                <div className="flex flex-col gap-0.5">
                  <label className="font-label text-xs text-on-surface font-medium">
                    {isFirstTimeSuperAdminSetup ? 'Super Admin Email Address' : 'Email or Phone Number'}
                  </label>
                  <input
                    type={isFirstTimeSuperAdminSetup ? 'email' : 'text'}
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      selectedRole === 'super_admin'
                        ? 'admin@smartq.com'
                        : 'Enter registered email or phone'
                    }
                    className="w-full h-10 sm:h-11 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                </div>

                {/* Password Field */}
                <div className="flex flex-col gap-0.5">
                  <label className="font-label text-xs text-on-surface font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-10 sm:h-11 pl-3 pr-10 rounded-lg border border-outline bg-surface-white font-body text-xs sm:text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 w-10 flex items-center justify-center text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs py-0.5">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-on-surface font-medium">Remember Me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="font-label text-primary hover:text-primary-hover font-semibold"
                  >
                    Forgot Password?
                  </Link>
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
                      <span>
                        {isFirstTimeSuperAdminSetup
                          ? 'Creating Super Admin...'
                          : 'Verifying Credentials...'}
                      </span>
                    </>
                  ) : (
                    <span>
                      {isFirstTimeSuperAdminSetup
                        ? 'Create Super Admin Account'
                        : `Login as ${activeRoleData?.title}`}
                    </span>
                  )}
                </button>
              </form>
            </>
          )}

          {/* VIEW B: OTP TWO-FACTOR VERIFICATION */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3 animate-in fade-in duration-150">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs text-on-surface font-semibold text-center">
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
                  className="w-full h-12 text-center tracking-[10px] font-mono text-xl font-bold rounded-xl border-2 border-outline bg-surface-white text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
                <span className="text-[10px] text-center text-on-surface-muted font-body">
                  Code expires in 5 minutes.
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
                    <span>Confirm & Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              {/* Resend Cooldown Section */}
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
          )}

          {/* Footer Links */}
          <div className="text-center font-body text-xs text-on-surface-muted pt-2 sm:pt-2.5 border-t border-outline/70 flex flex-col gap-1.5">
            <div>
              Don't have an account?{' '}
              <Link
                to="/register"
                className="font-label text-primary hover:text-primary-hover font-bold"
              >
                Create Account
              </Link>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setStep('credentials');
                  setError('');
                }}
                className="text-[11px] text-on-surface-muted hover:text-primary underline cursor-pointer"
              >
                Switch to different account type
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
