import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Coins,
  History,
  ShieldCheck,
  PackageCheck,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import subscriptionService from '../../services/subscriptionService';
import { openRazorpayModal } from '../../utils/razorpayCheckout';
import { useAuth } from '../../context/AuthContext';

export default function SubscriptionManagement() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subData, setSubData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [extraPackages, setExtraPackages] = useState([]);
  const [tokenTransactions, setTokenTransactions] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [subscriptionHistory, setSubscriptionHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('plans'); // 'plans' | 'transactions' | 'payments' | 'history'
  const [processingPayment, setProcessingPayment] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch all subscription and wallet data
  const fetchData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setErrorMsg('');

    try {
      const [subRes, plansRes, txRes, payRes, histRes] = await Promise.all([
        subscriptionService.getMySubscription(),
        subscriptionService.getAvailablePlans(),
        subscriptionService.getMyTokenTransactions({ limit: 15 }),
        subscriptionService.getMyPaymentHistory(),
        subscriptionService.getMySubscriptionHistory(),
      ]);

      if (subRes.success) setSubData(subRes.data.subscription);
      if (plansRes.success) {
        setPlans(plansRes.data.plans || []);
        setExtraPackages(plansRes.data.extraPackages || []);
      }
      if (txRes.success) setTokenTransactions(txRes.data.transactions || []);
      if (payRes.success) setPaymentHistory(payRes.data || []);
      if (histRes.success) setSubscriptionHistory(histRes.data || []);
    } catch (err) {
      console.error('Error fetching subscription details:', err);
      setErrorMsg(err.message || 'Unable to load subscription and wallet data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle plan upgrade checkout
  const handleUpgradePlan = async (plan) => {
    if (plan.id === subData?.planId) return;
    if (plan.isCustom) {
      alert('For Enterprise custom quota and pricing, please contact Super Admin support.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setProcessingPayment(true);

    try {
      // 1. Create order on backend
      const orderRes = await subscriptionService.createPaymentOrder({
        paymentType: 'subscription_upgrade',
        planId: plan.id,
      });

      if (!orderRes.success) {
        throw new Error(orderRes.message || 'Failed to initiate payment.');
      }

      // 2. Open Razorpay modal
      await openRazorpayModal({
        order: orderRes.data,
        customerDetails: {
          name: user?.name,
          email: user?.email,
          phone: user?.phone,
        },
        onSuccess: async (rzpResponse) => {
          try {
            // 3. Verify payment signature on backend
            const verifyRes = await subscriptionService.verifyPayment({
              razorpayOrderId: rzpResponse.razorpay_order_id,
              razorpayPaymentId: rzpResponse.razorpay_payment_id,
              razorpaySignature: rzpResponse.razorpay_signature,
              paymentType: 'subscription_upgrade',
              planId: plan.id,
            });

            if (verifyRes.success) {
              setSuccessMsg(`Successfully upgraded to ${plan.displayName}! Fresh monthly tokens allocated.`);
              fetchData(true);
            } else {
              setErrorMsg(verifyRes.message || 'Payment verification failed.');
            }
          } catch (vErr) {
            setErrorMsg(vErr.message || 'Error verifying payment with server.');
          } finally {
            setProcessingPayment(false);
          }
        },
        onDismiss: () => {
          setProcessingPayment(false);
        },
        onError: (errMsg) => {
          setErrorMsg(errMsg || 'Payment was declined or cancelled.');
          setProcessingPayment(false);
        },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to initiate checkout.');
      setProcessingPayment(false);
    }
  };

  // Handle extra tokens purchase
  const handlePurchaseExtraTokens = async (pkg) => {
    setErrorMsg('');
    setSuccessMsg('');
    setProcessingPayment(true);

    try {
      const orderRes = await subscriptionService.createPaymentOrder({
        paymentType: 'extra_tokens',
        extraPackageId: pkg.id,
      });

      if (!orderRes.success) {
        throw new Error(orderRes.message || 'Failed to initiate extra tokens order.');
      }

      await openRazorpayModal({
        order: orderRes.data,
        customerDetails: {
          name: user?.name,
          email: user?.email,
          phone: user?.phone,
        },
        onSuccess: async (rzpResponse) => {
          try {
            const verifyRes = await subscriptionService.verifyPayment({
              razorpayOrderId: rzpResponse.razorpay_order_id,
              razorpayPaymentId: rzpResponse.razorpay_payment_id,
              razorpaySignature: rzpResponse.razorpay_signature,
              paymentType: 'extra_tokens',
              extraPackageId: pkg.id,
            });

            if (verifyRes.success) {
              setSuccessMsg(`Successfully purchased ${pkg.displayName}! Added to your carry-forward balance.`);
              fetchData(true);
            } else {
              setErrorMsg(verifyRes.message || 'Payment verification failed.');
            }
          } catch (vErr) {
            setErrorMsg(vErr.message || 'Error verifying payment.');
          } finally {
            setProcessingPayment(false);
          }
        },
        onDismiss: () => {
          setProcessingPayment(false);
        },
        onError: (errMsg) => {
          setErrorMsg(errMsg || 'Payment was declined or cancelled.');
          setProcessingPayment(false);
        },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to purchase extra tokens.');
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="font-body text-xs text-on-surface-muted">Loading Subscription & Usage details...</p>
      </div>
    );
  }

  const isLimitReached = subData?.totalAvailableTokens <= 0;
  const usagePercentage = subData?.usagePercentage || 0;
  const isHighUsage = usagePercentage >= 90;
  const isWarningUsage = usagePercentage >= 75 && !isHighUsage;

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-6 p-1 sm:p-2 animate-in fade-in duration-150">
      {/* 1. Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
              Subscription & Usage
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-label font-bold uppercase tracking-wider ${
                subData?.subscriptionStatus === 'active'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {subData?.subscriptionStatus || 'Active'}
            </span>
          </div>
          <p className="font-body text-xs sm:text-sm text-on-surface-muted mt-1">
            Track queue registration token consumption, monthly renewal, and purchased token packages.
          </p>
        </div>

        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 self-start sm:self-auto h-10 px-4 rounded-lg border border-outline bg-surface-white hover:bg-surface-ivory text-xs font-label font-medium text-on-surface transition-all cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Balance'}</span>
        </button>
      </div>

      {/* 2. Global Feedback Alerts */}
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

      {/* 3. Token Limit Reached Critical Banner */}
      {isLimitReached && (
        <div className="p-4 sm:p-5 rounded-2xl border-2 border-rose-300 bg-rose-50 text-rose-900 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-title text-base sm:text-lg font-bold text-rose-950">
                Token Limit Reached (0 Tokens Available)
              </h2>
              <p className="font-body text-xs sm:text-sm text-rose-800 mt-0.5">
                New customer queue registrations are currently paused for your organization. Please upgrade your plan or purchase extra tokens to immediately resume queue bookings.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('plans')}
              className="flex-1 sm:flex-none h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-label text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap"
            >
              Upgrade Plan
            </button>
            <button
              onClick={() => setActiveTab('extra')}
              className="flex-1 sm:flex-none h-10 px-4 rounded-xl border border-rose-300 bg-surface-white hover:bg-rose-100 text-rose-900 font-label text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap"
            >
              Buy Extra Tokens
            </button>
          </div>
        </div>
      )}

      {/* 4. High Usage Warning (75% or 90%) */}
      {!isLimitReached && (isHighUsage || isWarningUsage) && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl border font-body text-xs sm:text-sm flex items-center gap-3 shadow-xs ${
            isHighUsage
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-indigo-200 bg-indigo-50 text-indigo-900'
          }`}
        >
          <TrendingUp className="w-4 h-4 shrink-0" />
          <div className="flex-1">
            <span className="font-bold">Usage Warning:</span>{' '}
            {isHighUsage
              ? `You have consumed 90% of your monthly token allowance (${subData?.subscriptionTokensUsed}/${subData?.monthlyTokenAllowance}). Only ${subData?.totalAvailableTokens} tokens remaining.`
              : `You have consumed 75% of your monthly token allowance. Consider upgrading if you expect upcoming peak traffic.`}
          </div>
        </div>
      )}

      {/* 5. Six Core Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {/* Card 1: Current Plan */}
        <div className="p-4 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-on-surface-muted text-xs font-label">
            <span>Current Plan</span>
            <Sparkles className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="mt-2">
            <div className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {subData?.planName}
            </div>
            <div className="font-body text-[11px] text-on-surface-muted">
              {subData?.planId === 'free' ? 'One-Time 500' : 'Monthly Allowance'}
            </div>
          </div>
        </div>

        {/* Card 2: Total Available Tokens */}
        <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-indigo-900 text-xs font-label font-semibold">
            <span>Total Available</span>
            <Coins className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2">
            <div className={`font-headline text-2xl font-bold ${isLimitReached ? 'text-rose-600' : 'text-indigo-600'}`}>
              {subData?.totalAvailableTokens?.toLocaleString()}
            </div>
            <div className="font-body text-[11px] text-on-surface-muted">
              Ready for booking
            </div>
          </div>
        </div>

        {/* Card 3: Monthly Plan Quota */}
        <div className="p-4 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-on-surface-muted text-xs font-label">
            <span>Plan Quota</span>
            <CreditCard className="w-3.5 h-3.5 text-on-surface-muted" />
          </div>
          <div className="mt-2">
            <div className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {subData?.monthlyTokenAllowance?.toLocaleString()}
            </div>
            <div className="font-body text-[11px] text-on-surface-muted">
              Monthly allowance
            </div>
          </div>
        </div>

        {/* Card 4: Used Subscription Tokens */}
        <div className="p-4 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-on-surface-muted text-xs font-label">
            <span>Tokens Used</span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="mt-2">
            <div className="font-headline text-lg sm:text-xl font-bold text-amber-600">
              {subData?.subscriptionTokensUsed?.toLocaleString()}
            </div>
            <div className="font-body text-[11px] text-on-surface-muted">
              This cycle ({usagePercentage}%)
            </div>
          </div>
        </div>

        {/* Card 5: Remaining Monthly Tokens */}
        <div className="p-4 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-on-surface-muted text-xs font-label">
            <span>Monthly Left</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="font-headline text-lg sm:text-xl font-bold text-emerald-600">
              {subData?.subscriptionTokensRemaining?.toLocaleString()}
            </div>
            <div className="font-body text-[11px] text-on-surface-muted">
              Expires at renewal
            </div>
          </div>
        </div>

        {/* Card 6: Purchased Extra Tokens */}
        <div className="p-4 rounded-xl border border-outline bg-surface-white flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-on-surface-muted text-xs font-label">
            <span>Extra Tokens</span>
            <PackageCheck className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="mt-2">
            <div className="font-headline text-lg sm:text-xl font-bold text-purple-600">
              {subData?.extraPurchasedTokens?.toLocaleString()}
            </div>
            <div className="font-body text-[11px] text-emerald-700 font-semibold">
              Carries forward
            </div>
          </div>
        </div>
      </div>

      {/* 6. Usage Progress Monitoring Bar */}
      <div className="p-5 sm:p-6 rounded-2xl border border-outline bg-surface-white shadow-xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
              Monthly Token Consumption
            </h2>
            <p className="font-body text-xs text-on-surface-muted">
              Subscription tokens are deducted first on every queue booking. Extra tokens are consumed when subscription tokens reach zero.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-label text-on-surface-muted">
            {subData?.renewalDate ? (
              <span className="flex items-center gap-1.5 bg-surface-ivory px-3 py-1 rounded-lg border border-outline">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>Renews: <strong>{new Date(subData.renewalDate).toLocaleDateString()}</strong></span>
              </span>
            ) : (
              <span className="bg-surface-ivory px-3 py-1 rounded-lg border border-outline text-on-surface-muted">
                Free Plan: One-Time Allocation
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex flex-col gap-1.5">
          <div className="w-full h-3 rounded-full bg-surface-ivory border border-outline/50 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                usagePercentage >= 90
                  ? 'bg-rose-500'
                  : usagePercentage >= 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(2, usagePercentage))}%` }}
            />
          </div>
          <div className="flex justify-between text-xs font-body text-on-surface-muted">
            <span>
              <strong>{subData?.subscriptionTokensUsed?.toLocaleString()}</strong> tokens used
            </span>
            <span>
              <strong>{usagePercentage}%</strong> of monthly quota (
              {subData?.subscriptionTokensRemaining?.toLocaleString()} left)
            </span>
          </div>
        </div>
      </div>

      {/* 7. Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-outline overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('plans')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-label text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'plans'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Subscription Plans</span>
        </button>

        <button
          onClick={() => setActiveTab('extra')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-label text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'extra'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>Buy Extra Tokens</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
            Carries Forward
          </span>
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-label text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'transactions'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Token Transactions</span>
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-label text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'payments'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Payment History</span>
        </button>
      </div>

      {/* TAB CONTENT 1: AVAILABLE SUBSCRIPTION PLANS */}
      {activeTab === 'plans' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              Usage-Based Subscription Plans
            </h2>
            <p className="font-body text-xs sm:text-sm text-on-surface-muted">
              All plans include 100% of SmartQ features, multi-counters, reports, and staff portals. You only pay for your registration volume.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const isCurrent = subData?.planId === plan.id;
              const isEnterprise = plan.isCustom;

              return (
                <div
                  key={plan.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between transition-all duration-150 ${
                    isCurrent
                      ? 'border-primary bg-indigo-50/20 shadow-sm ring-1 ring-primary/30'
                      : 'border-outline bg-surface-white hover:border-gray-400 hover:shadow-xs'
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-xs font-bold uppercase tracking-wider text-primary">
                        {plan.badge || plan.name}
                      </span>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[11px] font-label font-semibold">
                          Current Plan
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-headline text-xl font-bold text-on-surface">
                        {plan.displayName}
                      </h3>
                      <p className="font-body text-xs text-on-surface-muted mt-0.5">
                        {plan.description}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-1 my-2">
                      {isEnterprise ? (
                        <span className="font-headline text-2xl font-bold text-on-surface">
                          Custom
                        </span>
                      ) : (
                        <>
                          <span className="font-headline text-3xl font-extrabold text-on-surface">
                            ₹{plan.price}
                          </span>
                          <span className="font-body text-xs text-on-surface-muted">
                            {plan.billingPeriod === 'one-time' ? '/ one-time' : '/ month'}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-surface-ivory border border-outline/70 flex items-center justify-between text-xs">
                      <span className="font-label font-medium text-on-surface">Monthly Token Quota:</span>
                      <strong className="font-headline text-sm font-bold text-primary">
                        {plan.tokenLimit ? `${plan.tokenLimit.toLocaleString()} tokens` : 'Custom Allowance'}
                      </strong>
                    </div>

                    {/* Features list */}
                    <ul className="flex flex-col gap-2 pt-2 border-t border-outline/60 text-xs font-body text-on-surface">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>All SmartQ features included</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Live queue tracking & token counters</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Multi-branch and staff management</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Preserves extra purchased tokens</span>
                      </li>
                    </ul>
                  </div>

                  <div className="pt-5 mt-4 border-t border-outline/60">
                    {isCurrent ? (
                      <button
                        disabled
                        className="w-full h-10 rounded-xl bg-surface-ivory border border-outline text-on-surface-muted font-label text-xs font-semibold cursor-not-allowed"
                      >
                        Active Plan
                      </button>
                    ) : isEnterprise ? (
                      <button
                        onClick={() => alert('Please contact Super Admin for Enterprise plan quote and custom token provisioning.')}
                        className="w-full h-10 rounded-xl border border-primary text-primary hover:bg-surface-lavender font-label text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Contact for Enterprise
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUpgradePlan(plan)}
                        disabled={processingPayment}
                        className="w-full h-10 rounded-xl bg-primary hover:bg-primary-hover text-white font-label text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <span>Upgrade to {plan.name}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: EXTRA TOKEN PACKAGES */}
      {activeTab === 'extra' && (
        <div className="flex flex-col gap-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
            <Coins className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <h3 className="font-bold">Carry-Forward Guarantee</h3>
              <p className="mt-0.5 text-emerald-800">
                Extra purchased tokens <strong>never expire</strong>. They carry forward month-to-month and are consumed only when your monthly subscription quota is completely exhausted.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {extraPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="p-5 rounded-2xl border border-outline bg-surface-white hover:border-emerald-500 hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Carry-Forward
                    </span>
                    <span className="text-[11px] font-body text-on-surface-muted">
                      {pkg.pricePerToken} / token
                    </span>
                  </div>

                  <div>
                    <h3 className="font-headline text-xl font-bold text-on-surface">
                      {pkg.displayName}
                    </h3>
                    <p className="font-body text-xs text-on-surface-muted mt-0.5">
                      Adds {pkg.tokens.toLocaleString()} tokens to your persistent balance.
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1 my-2">
                    <span className="font-headline text-3xl font-extrabold text-on-surface">
                      ₹{pkg.price}
                    </span>
                    <span className="font-body text-xs text-on-surface-muted">
                      one-time
                    </span>
                  </div>

                  <ul className="flex flex-col gap-2 pt-2 border-t border-outline/60 text-xs font-body text-on-surface">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{pkg.tokens.toLocaleString()} customer queue registrations</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Never expires on monthly renewal</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Instant balance credit upon payment</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-5 mt-4 border-t border-outline/60">
                  <button
                    onClick={() => handlePurchaseExtraTokens(pkg)}
                    disabled={processingPayment}
                    className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-label text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>Purchase Package</span>
                    <Coins className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: TOKEN TRANSACTION HISTORY */}
      {activeTab === 'transactions' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Token Transaction Audit Trail
            </h2>
            <p className="font-body text-xs text-on-surface-muted">
              Complete history of token deductions, monthly allocations, and extra token purchases.
            </p>
          </div>

          <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-body">
                <thead className="bg-surface-ivory border-b border-outline font-label text-[11px] text-on-surface-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Date & Time</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Change</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3 text-right">Updated Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline/60">
                  {tokenTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-on-surface-muted">
                        No token transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    tokenTransactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-surface-ivory/50">
                        <td className="px-4 py-3 whitespace-nowrap text-on-surface-muted">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-medium text-on-surface max-w-[280px] truncate">
                          {tx.description}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-surface-ivory border border-outline/70 font-mono text-[10px]">
                            {tx.transactionType}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              tx.tokenAmount > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {tx.tokenAmount > 0 ? `+${tx.tokenAmount}` : tx.tokenAmount}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-on-surface-muted capitalize">
                          {tx.tokenSource?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right font-bold text-on-surface">
                          {tx.updatedBalance?.total?.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Verified Payment Receipts
            </h2>
            <p className="font-body text-xs text-on-surface-muted">
              Official transaction receipts verified through Razorpay.
            </p>
          </div>

          <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-body">
                <thead className="bg-surface-ivory border-b border-outline font-label text-[11px] text-on-surface-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Plan / Package</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline/60">
                  {paymentHistory.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-on-surface-muted">
                        No payments recorded yet. You are on the free plan.
                      </td>
                    </tr>
                  ) : (
                    paymentHistory.map((p) => (
                      <tr key={p._id} className="hover:bg-surface-ivory/50">
                        <td className="px-4 py-3 whitespace-nowrap text-on-surface-muted">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-primary">
                          {p.razorpayPaymentId || p.razorpayOrderId}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap capitalize text-on-surface">
                          {p.paymentType?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3 font-medium text-on-surface">
                          {p.planName || (p.extraTokens ? `${p.extraTokens} Extra Tokens` : '-')}
                        </td>
                        <td className="px-4 py-3 font-bold text-on-surface">
                          ₹{p.amount?.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                            {p.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
