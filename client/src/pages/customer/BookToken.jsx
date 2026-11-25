import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import serviceManagementService from '../../services/service.service';
import tokenService from '../../services/token.service';

export default function BookToken() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [organizations, setOrganizations] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);

  const [selectedOrgId, setSelectedOrgId] = useState(searchParams.get('orgId') || '');
  const [selectedBranchId, setSelectedBranchId] = useState(searchParams.get('branchId') || '');
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const orgs = organizationService.getApproved();
    setOrganizations(orgs);
    if (!selectedOrgId && orgs.length > 0) {
      setSelectedOrgId(orgs[0].id);
    }
  }, []);

  useEffect(() => {
    if (selectedOrgId) {
      const bList = branchService.getByOrganization(selectedOrgId);
      setBranches(bList);
      if (bList.length > 0 && !selectedBranchId) {
        setSelectedBranchId(bList[0].id);
      }
      const sList = serviceManagementService.getByOrganization(selectedOrgId);
      setServices(sList);
      if (sList.length > 0 && !selectedServiceId) {
        setSelectedServiceId(sList[0].id);
      }
    } else {
      setBranches([]);
      setServices([]);
    }
  }, [selectedOrgId]);

  const selectedService = services.find((s) => String(s.id) === String(selectedServiceId));
  const selectedBranch = branches.find((b) => String(b.id) === String(selectedBranchId));
  const selectedOrg = organizations.find((o) => String(o.id) === String(selectedOrgId));

  // Current queue length for selected branch/service
  const waitingTokens = selectedBranchId
    ? tokenService.getByBranch(selectedBranchId).filter((t) => t.status === 'waiting')
    : [];

  const handleBookToken = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedOrgId) {
      setError('Please select an organization.');
      return;
    }
    if (!selectedBranchId && branches.length > 0) {
      setError('Please select a branch.');
      return;
    }
    if (!selectedServiceId && services.length > 0) {
      setError('Please select a service.');
      return;
    }

    try {
      setSubmitting(true);
      const token = await tokenService.bookToken({
        organizationId: selectedOrgId,
        branchId: selectedBranchId || 'main_branch',
        serviceId: selectedServiceId || 'gen_service',
        customerId: user.id,
        customerName: user.name,
        customerPhone: user.phone || '',
        customerEmail: user.email || '',
        notes,
      });

      // Navigate to live tracking for this token
      navigate(`/customer/tracking?tokenId=${token.id || token._id}`);
    } catch (err) {
      setError(
        err.message ||
          'Failed to book token. The facility might have reached its queue token quota.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[720px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          Book a Digital Queue Token
        </h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Select your desired service and facility to generate your persistent queue token.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded border border-danger/20 bg-danger-tint text-danger font-body text-body-sm">
          {error}
        </div>
      )}

      {organizations.length === 0 ? (
        <div className="bg-surface-white border border-outline border-dashed rounded-xl p-8 sm:p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-full bg-surface-lavender text-primary flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-2xl">domain_disabled</span>
          </div>
          <h3 className="font-title text-xl font-semibold text-on-surface">
            No Organizations Available Yet
          </h3>
          <p className="font-body text-xs sm:text-body-sm text-on-surface-muted max-w-sm mt-1 mb-5">
            There are currently no approved service providers registered in LocalStorage. Once an organization is registered and approved, tokens can be booked here.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-outline bg-surface-white font-label text-sm text-on-surface hover:bg-surface-ivory transition-colors cursor-pointer"
            >
              <span>Back to Dashboard</span>
            </button>
            <button
              onClick={() => navigate('/customer/explore')}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">explore</span>
              <span>Explore Public Services</span>
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleBookToken}
          className="bg-surface-white border border-outline rounded-xl p-6 sm:p-8 flex flex-col gap-6 shadow-xs"
        >
          {/* Step 1: Organization */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface font-medium">
              1. Select Organization / Facility *
            </label>
            <select
              value={selectedOrgId}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                setSelectedBranchId('');
                setSelectedServiceId('');
              }}
              required
              className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.category || 'General'})
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Branch */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface font-medium">
              2. Select Branch
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {branches.length === 0 ? (
                <option value="main_branch">Main Branch / Head Office</option>
              ) : (
                branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.city || 'Central'}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Step 3: Service */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface font-medium">
              3. Select Service *
            </label>
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {services.length === 0 ? (
                <option value="gen_service">General Inquiry / Token</option>
              ) : (
                services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (~{s.estimatedDurationMinutes || 15} mins)
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Queue Snapshot Preview */}
          <div className="p-4 bg-surface-ivory rounded-lg border border-outline flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-body text-xs text-on-surface-muted">Current Queue Length</span>
              <span className="font-title text-base font-bold text-on-surface">
                {waitingTokens.length} waiting ahead
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="font-body text-xs text-on-surface-muted">Estimated Wait</span>
              <span className="font-title text-base font-bold text-primary">
                ~{waitingTokens.length * (selectedService?.estimatedDurationMinutes || 15)} mins
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">
              Notes / Special Assistance Requirements (Optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Senior citizen assistance, ration card quota pickup, etc."
              className="w-full p-3 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-primary text-on-primary font-label text-label-lg font-medium hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <span>Generating Token...</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
                <span>Confirm & Generate Token</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
