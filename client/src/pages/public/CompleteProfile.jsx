import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  User,
  Building2,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function CompleteProfile() {
  const location = useLocation();
  const navigate = useNavigate();
  const { completeProfile } = useAuth();

  const googleProfile = location.state?.googleProfile || {};
  const tempToken = location.state?.tempToken || '';

  const [name, setName] = useState(googleProfile.name || '');
  const [email] = useState(googleProfile.email || '');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer'); // 'customer' or 'org_admin'
  const [orgName, setOrgName] = useState('');
  const [category, setCategory] = useState('Healthcare');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categories = [
    'Healthcare',
    'Banking',
    'Citizen Services',
    'Government',
    'Retail & Commerce',
    'Utilities',
    'Education',
    'Other',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!tempToken) {
      setError('Google verification session missing or expired. Please sign in with Google again.');
      return;
    }

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!phone.trim()) {
      setError('Please enter your mobile phone number.');
      return;
    }

    if (role === 'org_admin' && !orgName.trim()) {
      setError('Please enter your organization name.');
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    try {
      setLoading(true);
      const user = await completeProfile({
        tempToken,
        name: name.trim(),
        phone: phone.trim(),
        role,
        organizationName: orgName.trim(),
        category,
        address: address.trim(),
        city: city.trim(),
      });

      if (user.role === 'org_admin') {
        navigate('/org-admin/dashboard');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Failed to complete profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full w-full flex flex-col items-center p-3 sm:p-4 md:p-6 bg-surface-ivory">
      <div className="w-full max-w-[460px] my-auto bg-surface-white border border-outline rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-3.5 animate-in fade-in duration-150">
        <div className="flex flex-col gap-1 text-center">
          <div className="w-12 h-12 rounded-full bg-surface-lavender text-primary flex items-center justify-center mx-auto mb-1">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
            Complete Your Profile
          </h1>
          <p className="font-body text-xs sm:text-body-sm text-on-surface-muted">
            Almost there! Please provide your phone number and account details to finalize your SmartQ account.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-danger/30 bg-danger-tint text-danger font-body text-xs sm:text-body-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Read-Only Verified Google Email */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-xs sm:text-label-sm font-semibold text-on-surface flex items-center justify-between">
              <span>Google Account (Verified)</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified</span>
              </span>
            </label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-outline/70 bg-surface-ivory/50 text-on-surface-muted text-xs sm:text-body-sm font-body cursor-not-allowed">
              <Mail className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{email || 'google_user@example.com'}</span>
            </div>
          </div>

          {/* Full Name */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="font-label text-xs sm:text-label-sm font-semibold text-on-surface">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="h-10 sm:h-11 px-3.5 rounded-xl border border-outline bg-surface-white font-body text-xs sm:text-body-sm text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />
          </div>

          {/* Phone Number */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="phone" className="font-label text-xs sm:text-label-sm font-semibold text-on-surface">
              Mobile Phone Number <span className="text-primary">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-muted" />
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full h-10 sm:h-11 pl-10 pr-3.5 rounded-xl border border-outline bg-surface-white font-body text-xs sm:text-body-sm text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
          </div>

          {/* Account Type Selection */}
          <div className="flex flex-col gap-1.5 pt-1">
            <label className="font-label text-xs sm:text-label-sm font-semibold text-on-surface">
              Account Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  role === 'customer'
                    ? 'border-primary bg-surface-lavender/30 ring-1 ring-primary'
                    : 'border-outline bg-surface-white hover:border-outline-hover'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4 text-primary" />
                  <span className="font-label text-xs sm:text-label-sm font-bold text-on-surface">Customer</span>
                </div>
                <span className="text-[11px] text-on-surface-muted font-body leading-tight">
                  Book tokens & track queues
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole('org_admin')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  role === 'org_admin'
                    ? 'border-primary bg-surface-lavender/30 ring-1 ring-primary'
                    : 'border-outline bg-surface-white hover:border-outline-hover'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="font-label text-xs sm:text-label-sm font-bold text-on-surface">Organization</span>
                </div>
                <span className="text-[11px] text-on-surface-muted font-body leading-tight">
                  Manage facility & counters
                </span>
              </button>
            </div>
          </div>

          {/* Organization Details if Org Admin */}
          {role === 'org_admin' && (
            <div className="flex flex-col gap-3 p-3.5 rounded-xl border border-outline bg-surface-ivory/40 animate-in fade-in duration-150">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-semibold text-on-surface">
                  Organization / Facility Name <span className="text-primary">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Apollo Clinic or Metro Bank"
                  className="h-10 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface font-body focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="font-label text-xs font-semibold text-on-surface">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 px-2.5 rounded-lg border border-outline bg-surface-white text-xs text-on-surface font-body focus:outline-none focus:border-primary"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label text-xs font-semibold text-on-surface">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="h-10 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface font-body focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Terms Agreement */}
          <div className="flex items-start gap-2 pt-1">
            <input
              id="terms"
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 rounded border-outline text-primary focus:ring-primary w-4 h-4 cursor-pointer"
            />
            <label htmlFor="terms" className="font-body text-xs text-on-surface-muted leading-snug cursor-pointer">
              I agree to the <Link to="/about" className="text-primary hover:underline">Terms of Service</Link> and{' '}
              <Link to="/about" className="text-primary hover:underline">Privacy Policy</Link>.
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 h-11 px-4 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.99] transition-all font-label font-bold text-xs sm:text-sm text-on-primary flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <span>Saving details...</span>
            ) : (
              <>
                <span>Complete Registration</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
