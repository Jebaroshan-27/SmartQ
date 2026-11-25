import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  CreditCard,
  TrendingUp,
  Coins,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Eye,
  Settings2,
  Sparkles,
  RefreshCw,
  X,
  Clock,
  ArrowUpDown,
  History,
  FileText,
  Plus,
  Trash2,
  Layers,
  Tag,
} from 'lucide-react';
import subscriptionService from '../../services/subscriptionService';

export default function SuperAdminSubscriptionManagement() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('usage');
  const [sortOrder, setSortOrder] = useState('desc');

  // Revenue analytics state
  const [revenueData, setRevenueData] = useState(null);

  // Selected organization for details modal
  const [selectedOrgDetails, setSelectedOrgDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Enterprise Custom Quota modal state
  const [enterpriseModalOrg, setEnterpriseModalOrg] = useState(null);
  const [customTokens, setCustomTokens] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [savingEnterprise, setSavingEnterprise] = useState(false);

  // Status Change modal state
  const [statusModalOrg, setStatusModalOrg] = useState(null);
  const [newStatus, setNewStatus] = useState('active');
  const [statusReason, setStatusReason] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Alerts
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Active section view
  const [activeSection, setActiveSection] = useState('organizations'); // 'organizations' | 'plans'

  // Plans state
  const [plans, setPlans] = useState([]);
  const [showCreatePlanModal, setShowCreatePlanModal] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [newPlanForm, setNewPlanForm] = useState({
    name: '',
    displayName: '',
    price: '',
    tokenLimit: '',
    billingPeriod: 'monthly',
    badge: '',
    description: '',
    status: 'active',
  });

  // Fetch overall statistics
  const fetchOverallStats = useCallback(async () => {
    try {
      const res = await subscriptionService.getAdminOverallStats();
      if (res.success) setStats(res.data);
    } catch (err) {
      console.error('Error fetching admin subscription stats:', err);
    }
  }, []);

  // Fetch revenue analytics
  const fetchRevenueAnalytics = useCallback(async () => {
    try {
      const res = await subscriptionService.getAdminRevenueAnalytics();
      if (res.success) setRevenueData(res.data);
    } catch (err) {
      console.error('Error fetching revenue analytics:', err);
    }
  }, []);

  // Fetch organization subscriptions table
  const fetchOrganizations = useCallback(
    async (page = 1) => {
      setErrorMsg('');
      try {
        const res = await subscriptionService.getAdminOrganizationsUsage({
          page,
          limit: pagination.limit,
          search: searchTerm,
          plan: selectedPlanFilter,
          status: selectedStatusFilter,
          sortBy,
          sortOrder,
        });

        if (res.success) {
          setOrganizations(res.data.organizations || []);
          setPagination(res.data.pagination || { page: 1, limit: 15, total: 0, pages: 1 });
        }
      } catch (err) {
        console.error('Error fetching organizations usage:', err);
        setErrorMsg(err.message || 'Failed to load organization subscriptions.');
      }
    },
    [searchTerm, selectedPlanFilter, selectedStatusFilter, sortBy, sortOrder, pagination.limit]
  );

  // Fetch all subscription plans from MongoDB
  const fetchPlans = useCallback(async () => {
    try {
      const res = await subscriptionService.getAdminPlans();
      if (res.success) setPlans(res.data || []);
    } catch (err) {
      console.error('Error fetching admin plans:', err);
    }
  }, []);

  const loadAll = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    await Promise.all([
      fetchOverallStats(),
      fetchOrganizations(1),
      fetchRevenueAnalytics(),
      fetchPlans(),
    ]);
    setLoading(false);
    setRefreshing(false);
  }, [fetchOverallStats, fetchOrganizations, fetchRevenueAnalytics, fetchPlans]);

  // Handle plan creation in MongoDB
  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!newPlanForm.name.trim() || newPlanForm.price === '' || newPlanForm.tokenLimit === '') {
      setErrorMsg('Please fill in all required plan fields (Name, Price, Token Allowance).');
      return;
    }
    setSavingPlan(true);
    setErrorMsg('');
    try {
      const res = await subscriptionService.createPlan({
        name: newPlanForm.name.trim(),
        displayName: newPlanForm.displayName.trim() || `${newPlanForm.name.trim()} Plan`,
        price: Number(newPlanForm.price),
        tokenLimit: Number(newPlanForm.tokenLimit),
        billingPeriod: newPlanForm.billingPeriod,
        badge: newPlanForm.badge.trim(),
        description: newPlanForm.description.trim(),
        status: newPlanForm.status,
      });

      if (res.success) {
        setSuccessMsg(`Plan "${res.data.name}" successfully created and saved permanently in MongoDB!`);
        setShowCreatePlanModal(false);
        fetchPlans();
        loadAll(true);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create subscription plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  // Handle plan delete or archive
  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Are you sure you want to delete or archive the "${plan.name}" plan?`)) return;
    setErrorMsg('');
    try {
      const res = await subscriptionService.deletePlan(plan.planId || plan._id);
      if (res.success) {
        setSuccessMsg(res.message || `Plan "${plan.name}" deleted.`);
        fetchPlans();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete plan.');
    }
  };

  // Handle toggling plan status
  const handleTogglePlanStatus = async (plan) => {
    const updatedStatus = plan.status === 'active' ? 'inactive' : 'active';
    setErrorMsg('');
    try {
      const res = await subscriptionService.updatePlan(plan.planId || plan._id, {
        status: updatedStatus,
      });
      if (res.success) {
        setSuccessMsg(`Plan "${plan.name}" status updated to ${updatedStatus}.`);
        fetchPlans();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update plan status.');
    }
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Handle opening detailed view for an organization
  const handleViewOrgDetails = async (orgId) => {
    setLoadingDetails(true);
    setSelectedOrgDetails(null);
    try {
      const res = await subscriptionService.getAdminOrganizationDetails(orgId);
      if (res.success) {
        setSelectedOrgDetails(res.data);
      }
    } catch (err) {
      alert(err.message || 'Unable to load organization details.');
    } finally {
      setLoadingDetails(false);
    }
  };

  // Submit Enterprise Custom Quota
  const handleSaveEnterprise = async (e) => {
    e.preventDefault();
    if (!enterpriseModalOrg) return;
    setSavingEnterprise(true);
    setErrorMsg('');
    try {
      const res = await subscriptionService.configureEnterpriseQuota(
        enterpriseModalOrg.organizationId,
        {
          customTokens: Number(customTokens),
          customPrice: customPrice ? Number(customPrice) : null,
          notes: customNotes,
        }
      );

      if (res.success) {
        setSuccessMsg(`Enterprise quota configured for ${enterpriseModalOrg.organizationName}!`);
        setEnterpriseModalOrg(null);
        setCustomTokens('');
        setCustomPrice('');
        setCustomNotes('');
        loadAll(true);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to configure enterprise quota.');
    } finally {
      setSavingEnterprise(false);
    }
  };

  // Submit Subscription Status Update
  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!statusModalOrg) return;
    setSavingStatus(true);
    setErrorMsg('');
    try {
      const res = await subscriptionService.setSubscriptionStatus(
        statusModalOrg.organizationId,
        {
          status: newStatus,
          reason: statusReason,
        }
      );

      if (res.success) {
        setSuccessMsg(`Subscription status updated to "${newStatus}" for ${statusModalOrg.organizationName}!`);
        setStatusModalOrg(null);
        setStatusReason('');
        loadAll(true);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update subscription status.');
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="font-body text-xs text-on-surface-muted">Loading Subscription & Token Monitoring...</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto flex flex-col gap-6 p-1 sm:p-2 animate-in fade-in duration-150">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
              Subscription & Token Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-label font-bold bg-purple-100 text-purple-900">
              Super Admin Console
            </span>
          </div>
          <p className="font-body text-xs sm:text-sm text-on-surface-muted mt-1">
            Platform-wide organization subscription tracking, monthly token allowances, custom enterprise quotas, and verified revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => {
              setNewPlanForm({
                name: '',
                displayName: '',
                price: '',
                tokenLimit: '',
                billingPeriod: 'monthly',
                badge: '',
                description: '',
                status: 'active',
              });
              setShowCreatePlanModal(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-label font-semibold transition-all cursor-pointer shadow-xs active:scale-[0.99] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Plan</span>
          </button>

          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-outline bg-surface-white hover:bg-surface-ivory text-xs font-label font-medium text-on-surface transition-all cursor-pointer shadow-xs disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-body text-xs sm:text-sm flex items-start gap-2.5 shadow-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 font-body text-xs sm:text-sm flex items-start gap-2.5 shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          <div className="flex-1">{successMsg}</div>
        </div>
      )}

      {/* 2. Overall Platform Statistics (9 Core Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-9 gap-3">
        {/* 1. Total Organizations */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">1. Total Orgs</span>
          <div className="font-headline text-xl font-bold text-on-surface mt-1">
            {stats?.totalOrganizations || 0}
          </div>
          <span className="text-[10px] font-body text-on-surface-muted">Registered</span>
        </div>

        {/* 2. Active Subscriptions */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">2. Active Subs</span>
          <div className="font-headline text-xl font-bold text-emerald-600 mt-1">
            {stats?.activeSubscriptions || 0}
          </div>
          <span className="text-[10px] font-body text-emerald-700">Healthy</span>
        </div>

        {/* 3. Free Plan Organizations */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">3. Free Orgs</span>
          <div className="font-headline text-xl font-bold text-on-surface mt-1">
            {stats?.freePlanOrganizations || 0}
          </div>
          <span className="text-[10px] font-body text-on-surface-muted">500 Initial</span>
        </div>

        {/* 4. Paid Plan Organizations */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">4. Paid Orgs</span>
          <div className="font-headline text-xl font-bold text-primary mt-1">
            {stats?.paidPlanOrganizations || 0}
          </div>
          <span className="text-[10px] font-body text-primary font-semibold">Subscribed</span>
        </div>

        {/* 5. Total Tokens Allocated */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">5. Total Allocated</span>
          <div className="font-headline text-xl font-bold text-on-surface mt-1">
            {stats?.totalTokensAllocated?.toLocaleString() || 0}
          </div>
          <span className="text-[10px] font-body text-on-surface-muted">Platform Quota</span>
        </div>

        {/* 6. Total Tokens Consumed */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">6. Consumed</span>
          <div className="font-headline text-xl font-bold text-amber-600 mt-1">
            {stats?.totalTokensConsumed?.toLocaleString() || 0}
          </div>
          <span className="text-[10px] font-body text-amber-700">Queue Bookings</span>
        </div>

        {/* 7. Total Remaining Tokens */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">7. Remaining</span>
          <div className="font-headline text-xl font-bold text-emerald-600 mt-1">
            {stats?.totalRemainingTokens?.toLocaleString() || 0}
          </div>
          <span className="text-[10px] font-body text-emerald-700">Available</span>
        </div>

        {/* 8. Total Extra Tokens Purchased */}
        <div className="p-3.5 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <span className="text-[11px] font-label text-on-surface-muted truncate">8. Extra Purchased</span>
          <div className="font-headline text-xl font-bold text-purple-600 mt-1">
            {stats?.totalExtraTokensPurchased?.toLocaleString() || 0}
          </div>
          <span className="text-[10px] font-body text-purple-700">Carry-forward</span>
        </div>

        {/* 9. Total Verified Subscription Revenue */}
        <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50 flex flex-col justify-between shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-label text-indigo-900 font-bold truncate">9. Total Revenue</span>
          <div className="font-headline text-xl font-extrabold text-indigo-700 mt-1">
            ₹{stats?.totalVerifiedRevenue?.toLocaleString() || 0}
          </div>
          <span className="text-[10px] font-body text-indigo-800">Verified Razorpay</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-outline pb-2 overflow-x-auto whitespace-nowrap">
        <button
          onClick={() => setActiveSection('organizations')}
          className={`flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-label font-semibold transition-all cursor-pointer shrink-0 ${
            activeSection === 'organizations'
              ? 'bg-primary text-white shadow-xs'
              : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-ivory'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Organizations Usage ({organizations.length})</span>
        </button>

        <button
          onClick={() => setActiveSection('plans')}
          className={`flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-label font-semibold transition-all cursor-pointer shrink-0 ${
            activeSection === 'plans'
              ? 'bg-primary text-white shadow-xs'
              : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-ivory'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Subscription Plans ({plans.length})</span>
        </button>
      </div>

      {/* SECTION A: ORGANIZATIONS USAGE */}
      {activeSection === 'organizations' && (
        <>
          {/* 3. Organizations Usage Table with Filters & Search */}
          <div className="p-4 sm:p-5 rounded-2xl border border-outline bg-surface-white shadow-xs flex flex-col gap-4 min-w-0 max-w-full">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
              Organizations Subscription & Token Balances
            </h2>
            <p className="font-body text-xs text-on-surface-muted">
              Monitor live consumption, manage subscription states, and assign Enterprise custom quotas.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted" />
              <input
                type="text"
                placeholder="Search organization..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-8 pr-3 rounded-lg border border-outline bg-surface-white font-body text-xs text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            {/* Plan Filter */}
            <select
              value={selectedPlanFilter}
              onChange={(e) => setSelectedPlanFilter(e.target.value)}
              className="h-10 px-2.5 rounded-lg border border-outline bg-surface-white font-body text-xs text-on-surface focus:border-primary focus:outline-none flex-1 sm:flex-none"
            >
              <option value="">All Plans</option>
              <option value="free">Free</option>
              <option value="starter">Starter</option>
              <option value="basic">Basic</option>
              <option value="growth">Growth</option>
              <option value="business">Business</option>
              <option value="enterprise">Enterprise</option>
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="h-10 px-2.5 rounded-lg border border-outline bg-surface-white font-body text-xs text-on-surface focus:border-primary focus:outline-none flex-1 sm:flex-none"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="expired">Expired</option>
              <option value="past_due">Past Due</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="border border-outline rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body">
              <thead className="bg-surface-ivory border-b border-outline font-label text-[11px] text-on-surface-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Monthly Allowance</th>
                  <th className="px-4 py-3">Used</th>
                  <th className="px-4 py-3">Remaining Sub</th>
                  <th className="px-4 py-3">Extra Tokens</th>
                  <th className="px-4 py-3">Usage %</th>
                  <th className="px-4 py-3">Renewal Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {organizations.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-8 text-center text-on-surface-muted">
                      No organization subscriptions match the selected criteria.
                    </td>
                  </tr>
                ) : (
                  organizations.map((org) => {
                    const isExhausted = org.totalAvailableTokens <= 0;
                    return (
                      <tr key={org.subscriptionId} className="hover:bg-surface-ivory/50">
                        <td className="px-4 py-3 font-semibold text-on-surface">
                          <div>{org.organizationName}</div>
                          <span className="font-mono text-[10px] text-on-surface-muted">
                            {org.organizationId}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-surface-lavender text-primary font-label text-[11px] font-semibold">
                            {org.currentPlan}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              org.subscriptionStatus === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {org.subscriptionStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-on-surface">
                          {org.totalTokenAllowance?.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-bold text-amber-600">
                          {org.usedTokens?.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-emerald-600">
                          {org.remainingTokens?.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-purple-600">
                          {org.extraPurchasedTokens?.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-surface-ivory border border-outline/50 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  org.usagePercentage >= 90
                                    ? 'bg-rose-500'
                                    : org.usagePercentage >= 75
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(3, org.usagePercentage))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-on-surface">
                              {org.usagePercentage}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-on-surface-muted text-[11px]">
                          {org.renewalDate
                            ? new Date(org.renewalDate).toLocaleDateString()
                            : 'Permanent (Free)'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleViewOrgDetails(org.organizationId)}
                              title="View Full Usage & Payment Details"
                              className="w-9 h-9 rounded-lg border border-outline hover:bg-surface-ivory text-on-surface flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setEnterpriseModalOrg(org);
                                setCustomTokens(org.totalTokenAllowance || 25000);
                                setCustomPrice(org.customPrice || 2999);
                              }}
                              title="Configure Enterprise Custom Quota"
                              className="w-9 h-9 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Settings2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setStatusModalOrg(org);
                                setNewStatus(org.subscriptionStatus);
                              }}
                              title="Update Subscription Status"
                              className="w-9 h-9 rounded-lg border border-outline hover:bg-surface-ivory text-on-surface flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Verified Revenue Summary Section */}
      <div className="p-5 rounded-2xl border border-outline bg-surface-white shadow-xs flex flex-col gap-4">
        <div>
          <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
            Verified Razorpay Revenue Monitoring
          </h2>
          <p className="font-body text-xs text-on-surface-muted">
            Strict audit: Calculated only from verified captured Razorpay transactions (excludes unverified/failed payments).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-outline bg-surface-ivory flex flex-col justify-between">
            <span className="text-xs font-label text-on-surface-muted">Subscription Upgrade Revenue</span>
            <div className="font-headline text-2xl font-bold text-primary mt-1">
              ₹{stats?.revenueBreakdown?.subscriptionRevenue?.toLocaleString() || 0}
            </div>
            <span className="text-[11px] font-body text-on-surface-muted">Recurring plan payments</span>
          </div>

          <div className="p-4 rounded-xl border border-outline bg-surface-ivory flex flex-col justify-between">
            <span className="text-xs font-label text-on-surface-muted">Extra Tokens Package Revenue</span>
            <div className="font-headline text-2xl font-bold text-purple-600 mt-1">
              ₹{stats?.revenueBreakdown?.extraTokensRevenue?.toLocaleString() || 0}
            </div>
            <span className="text-[11px] font-body text-on-surface-muted">Carry-forward token packs</span>
          </div>

          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50 flex flex-col justify-between">
            <span className="text-xs font-label text-indigo-900 font-bold">Total Verified Payments</span>
            <div className="font-headline text-2xl font-extrabold text-indigo-800 mt-1">
              ₹{stats?.totalVerifiedRevenue?.toLocaleString() || 0}
            </div>
            <span className="text-[11px] font-body text-indigo-900 font-medium">
              {stats?.revenueBreakdown?.verifiedTransactionsCount || 0} captured receipts
            </span>
          </div>
        </div>
      </div>
      </>
      )}

      {/* SECTION B: SUBSCRIPTION PLANS MANAGEMENT */}
      {activeSection === 'plans' && (
        <div className="p-4 sm:p-5 rounded-2xl border border-outline bg-surface-white shadow-xs flex flex-col gap-4 min-w-0 max-w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline pb-4">
            <div>
              <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                Subscription Plans Catalog (MongoDB)
              </h2>
              <p className="font-body text-xs text-on-surface-muted">
                All plans stored permanently in MongoDB. Active plans are immediately accessible for organizations to subscribe.
              </p>
            </div>
            <button
              onClick={() => {
                setNewPlanForm({
                  name: '',
                  displayName: '',
                  price: '',
                  tokenLimit: '',
                  billingPeriod: 'monthly',
                  badge: '',
                  description: '',
                  status: 'active',
                });
                setShowCreatePlanModal(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-label font-semibold shadow-xs transition-all cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Plan</span>
            </button>
          </div>

          {/* Plans Table */}
          <div className="overflow-x-auto border border-outline rounded-xl">
            <table className="w-full text-left font-body text-xs">
              <thead className="bg-surface-ivory border-b border-outline text-on-surface-muted font-label uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Plan Name</th>
                  <th className="px-4 py-3">Plan Slug / ID</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Monthly Allowance</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Badge</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {plans.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-on-surface-muted">
                      No subscription plans found. Click "Add New Plan" to create one in MongoDB.
                    </td>
                  </tr>
                ) : (
                  plans.map((p) => (
                    <tr key={p._id || p.planId} className="hover:bg-surface-ivory/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-on-surface">
                        <div>{p.displayName || p.name}</div>
                        {p.description && (
                          <div className="text-[11px] font-normal text-on-surface-muted line-clamp-1">
                            {p.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-primary">
                        {p.planId}
                      </td>
                      <td className="px-4 py-3 font-bold text-on-surface">
                        {p.price === 0 ? (
                          <span className="text-emerald-600 font-semibold">Free</span>
                        ) : p.price === null ? (
                          <span className="text-purple-600 font-semibold">Custom</span>
                        ) : (
                          `₹${p.price.toLocaleString()}`
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-700">
                        {p.tokenLimit ? `${p.tokenLimit.toLocaleString()} tokens` : 'Custom'}
                      </td>
                      <td className="px-4 py-3 capitalize text-on-surface-muted">
                        {p.billingPeriod || 'monthly'}
                      </td>
                      <td className="px-4 py-3">
                        {p.badge ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {p.badge}
                          </span>
                        ) : (
                          <span className="text-on-surface-muted text-[11px]">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            p.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {p.status || 'active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePlanStatus(p)}
                            title={p.status === 'active' ? 'Deactivate Plan' : 'Activate Plan'}
                            className="h-9 px-3 rounded-lg border border-outline text-xs font-medium hover:bg-surface-ivory text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {p.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          {p.planId !== 'free' && (
                            <button
                              type="button"
                              onClick={() => handleDeletePlan(p)}
                              title="Delete or Archive Plan"
                              className="w-9 h-9 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: ENTERPRISE CUSTOM QUOTA CONFIGURATION */}
      {enterpriseModalOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-[500px] max-h-[90vh] overflow-y-auto my-auto bg-surface-white rounded-2xl border border-outline p-5 sm:p-6 shadow-xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div>
                <h3 className="font-headline text-lg font-bold text-on-surface">
                  Configure Enterprise Plan
                </h3>
                <p className="font-body text-xs text-on-surface-muted">
                  Organization: <strong>{enterpriseModalOrg.organizationName}</strong>
                </p>
              </div>
              <button
                onClick={() => setEnterpriseModalOrg(null)}
                className="p-1.5 rounded-lg text-on-surface-muted hover:bg-surface-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEnterprise} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-medium text-on-surface">
                  Monthly Token Allowance *
                </label>
                <input
                  type="number"
                  required
                  min="1000"
                  value={customTokens}
                  onChange={(e) => setCustomTokens(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs focus:border-primary focus:outline-none"
                />
                <span className="text-[10px] text-on-surface-muted">
                  Tokens allocated per 30-day billing cycle.
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-medium text-on-surface">
                  Custom Monthly Price (₹ INR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="e.g. 4999"
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-medium text-on-surface">
                  Contract / Audit Notes
                </label>
                <textarea
                  rows="2"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Institutional contract reference or override rationale..."
                  className="w-full p-2.5 rounded-lg border border-outline bg-surface-white font-body text-xs focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-outline">
                <button
                  type="button"
                  onClick={() => setEnterpriseModalOrg(null)}
                  className="h-10 px-4 rounded-lg border border-outline text-xs font-label font-medium text-on-surface hover:bg-surface-ivory cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEnterprise}
                  className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-label font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingEnterprise ? 'Saving...' : 'Apply Enterprise Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SUBSCRIPTION STATUS UPDATE */}
      {statusModalOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-[450px] max-h-[90vh] overflow-y-auto my-auto bg-surface-white rounded-2xl border border-outline p-5 sm:p-6 shadow-xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div>
                <h3 className="font-headline text-lg font-bold text-on-surface">
                  Update Subscription Status
                </h3>
                <p className="font-body text-xs text-on-surface-muted">
                  Organization: <strong>{statusModalOrg.organizationName}</strong>
                </p>
              </div>
              <button
                onClick={() => setStatusModalOrg(null)}
                className="p-1.5 rounded-lg text-on-surface-muted hover:bg-surface-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStatus} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-medium text-on-surface">
                  New Status *
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-white font-body text-xs focus:border-primary focus:outline-none"
                >
                  <option value="active">Active (Permit queue registrations)</option>
                  <option value="suspended">Suspended (Pause queue registrations)</option>
                  <option value="expired">Expired</option>
                  <option value="canceled">Canceled</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-xs font-medium text-on-surface">
                  Reason / Audit Log Note
                </label>
                <textarea
                  rows="2"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="Reason for administrative status override..."
                  className="w-full p-2.5 rounded-lg border border-outline bg-surface-white font-body text-xs focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-outline">
                <button
                  type="button"
                  onClick={() => setStatusModalOrg(null)}
                  className="h-10 px-4 rounded-lg border border-outline text-xs font-label font-medium text-on-surface hover:bg-surface-ivory cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStatus}
                  className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-label font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ORGANIZATION FULL DETAILS DRAWER */}
      {selectedOrgDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-[800px] max-h-[90vh] my-auto bg-surface-white rounded-2xl border border-outline p-5 sm:p-6 shadow-xl flex flex-col gap-4 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div>
                <h3 className="font-headline text-lg font-bold text-on-surface">
                  {selectedOrgDetails.organization?.name} — Subscription Audit
                </h3>
                <p className="font-body text-xs text-on-surface-muted">
                  Official Email: {selectedOrgDetails.organization?.email} | Admin: {selectedOrgDetails.organization?.adminId?.name || 'Assigned'}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrgDetails(null)}
                className="p-1.5 rounded-lg text-on-surface-muted hover:bg-surface-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Balances summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-ivory border border-outline">
              <div>
                <span className="text-[11px] font-label text-on-surface-muted">Current Plan:</span>
                <div className="font-bold text-sm text-primary">
                  {selectedOrgDetails.subscription?.planName}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-label text-on-surface-muted">Monthly Allowance:</span>
                <div className="font-bold text-sm text-on-surface">
                  {selectedOrgDetails.subscription?.monthlyTokenAllowance?.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-label text-on-surface-muted">Monthly Left:</span>
                <div className="font-bold text-sm text-emerald-600">
                  {selectedOrgDetails.subscription?.subscriptionTokensRemaining?.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-label text-on-surface-muted">Extra Tokens:</span>
                <div className="font-bold text-sm text-purple-600">
                  {selectedOrgDetails.subscription?.extraPurchasedTokens?.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Token Transactions */}
            <div className="flex flex-col gap-2 mt-2">
              <h4 className="font-headline text-sm font-bold text-on-surface">
                Recent Token Audit Transactions
              </h4>
              <div className="border border-outline rounded-lg overflow-hidden max-h-[220px] overflow-y-auto">
                <table className="w-full text-left text-xs font-body">
                  <thead className="bg-surface-ivory border-b border-outline text-[10px] text-on-surface-muted uppercase">
                    <tr>
                      <th className="px-3 py-2">Time</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Description</th>
                      <th className="px-3 py-2">Change</th>
                      <th className="px-3 py-2 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/50">
                    {selectedOrgDetails.tokenTransactions?.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-3 text-center text-on-surface-muted">
                          No transactions recorded.
                        </td>
                      </tr>
                    ) : (
                      selectedOrgDetails.tokenTransactions?.map((tx) => (
                        <tr key={tx._id} className="hover:bg-surface-ivory/50">
                          <td className="px-3 py-1.5 whitespace-nowrap text-on-surface-muted">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[10px]">
                            {tx.transactionType}
                          </td>
                          <td className="px-3 py-1.5 text-on-surface truncate max-w-[200px]">
                            {tx.description}
                          </td>
                          <td
                            className={`px-3 py-1.5 font-semibold ${
                              tx.tokenAmount > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {tx.tokenAmount > 0 ? `+${tx.tokenAmount}` : tx.tokenAmount}
                          </td>
                          <td className="px-3 py-1.5 text-right font-bold text-on-surface">
                            {tx.updatedBalance?.total?.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-outline">
              <button
                onClick={() => setSelectedOrgDetails(null)}
                className="h-10 px-5 rounded-lg bg-surface-ivory border border-outline text-xs font-label font-medium text-on-surface hover:bg-surface-white cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CREATE SUBSCRIPTION PLAN MODAL */}
      {showCreatePlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto my-auto bg-surface-white rounded-2xl border border-outline p-5 sm:p-6 shadow-xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div>
                <h3 className="font-headline text-lg font-bold text-on-surface">
                  Create Subscription Plan
                </h3>
                <p className="font-body text-xs text-on-surface-muted">
                  Permanently saves the plan in MongoDB for organizations to subscribe.
                </p>
              </div>
              <button
                onClick={() => setShowCreatePlanModal(false)}
                className="p-1.5 rounded-lg text-on-surface-muted hover:bg-surface-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Professional"
                    value={newPlanForm.name}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Display Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Professional Plan"
                    value={newPlanForm.displayName}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, displayName: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 499"
                    value={newPlanForm.price}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, price: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Monthly Token Allowance *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 3000"
                    value={newPlanForm.tokenLimit}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, tokenLimit: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Billing Period
                  </label>
                  <select
                    value={newPlanForm.billingPeriod}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, billingPeriod: e.target.value })}
                    className="h-9 px-2.5 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="one-time">One-Time</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-label text-on-surface font-semibold">
                    Badge / Tag (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Recommended, Popular"
                    value={newPlanForm.badge}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, badge: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-label text-on-surface font-semibold">
                  Plan Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Short description of this plan for organizations..."
                  value={newPlanForm.description}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, description: e.target.value })}
                  className="p-2.5 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-label text-on-surface font-semibold">
                  Status
                </label>
                <select
                  value={newPlanForm.status}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, status: e.target.value })}
                  className="h-9 px-2.5 rounded-lg border border-outline bg-surface-white text-xs text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="active">Active (Visible to Organizations)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-outline">
                <button
                  type="button"
                  onClick={() => setShowCreatePlanModal(false)}
                  className="h-10 px-4 rounded-lg border border-outline bg-surface-white hover:bg-surface-ivory text-xs font-label font-medium text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-label font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {savingPlan ? 'Saving to MongoDB...' : 'Save Plan to MongoDB'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
