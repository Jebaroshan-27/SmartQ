import mongoose from 'mongoose';
import OrganizationSubscription from '../models/OrganizationSubscription.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import TokenTransaction from '../models/TokenTransaction.js';
import SubscriptionHistory from '../models/SubscriptionHistory.js';
import Notification from '../models/Notification.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import { notifyUsageLimitReached } from './notificationService.js';
import {
  PRICING_PLANS,
  EXTRA_TOKEN_PACKAGES,
  SUBSCRIPTION_STATUS,
  TOKEN_TRANSACTION_TYPES,
  getPricingPlan,
  getExtraTokenPackage,
} from '../config/pricingPlans.js';
import { emitToUser, broadcastEvent } from '../sockets/socketHandler.js';

/**
 * Retrieves the organization's subscription wallet or initializes the one-time Free Plan (500 tokens).
 * Free tokens are provided ONLY ONCE per organization and never reset monthly.
 */
export const getOrCreateSubscription = async (organizationId) => {
  if (!organizationId) {
    throw new Error('Organization ID is required.');
  }

  let sub = await OrganizationSubscription.findOne({ organizationId });

  if (!sub) {
    const freePlan = await SubscriptionPlan.findOne({ planId: 'free' });

    // Initialize one-time 500 Free Tokens for the newly registered or legacy organization
    sub = new OrganizationSubscription({
      organizationId,
      planRef: freePlan ? freePlan._id : null,
      planId: 'free',
      planName: 'Free',
      subscriptionStatus: SUBSCRIPTION_STATUS.ACTIVE,
      monthlyTokenAllowance: 500,
      subscriptionTokensUsed: 0,
      subscriptionTokensRemaining: 500,
      extraPurchasedTokens: 0,
      freeTokensAllocated: true,
      subscriptionStartDate: new Date(),
      renewalDate: null, // Free plan never resets
      lastBillingCycleStart: new Date(),
      usageAlertsSent: { p75: false, p90: false, p100: false },
    });

    await sub.save();

    // Log one-time initial allocation transaction
    await TokenTransaction.create({
      organizationId,
      transactionType: TOKEN_TRANSACTION_TYPES.FREE_ALLOCATION,
      tokenAmount: 500,
      tokenSource: 'free_tokens',
      previousBalance: {
        subscriptionRemaining: 0,
        extraPurchased: 0,
        total: 0,
      },
      updatedBalance: {
        subscriptionRemaining: 500,
        extraPurchased: 0,
        total: 500,
      },
      referenceId: 'FREE_WELCOME_500',
      description: 'One-time 500 free tokens allocated upon organization registration.',
    });

    // Record subscription history
    await SubscriptionHistory.create({
      organizationId,
      planName: 'Free',
      planId: 'free',
      action: 'INITIAL_FREE',
      tokenAllowance: 500,
      tokensConsumedInPeriod: 0,
      amount: 0,
      periodStart: new Date(),
      notes: 'Initial free plan activated with 500 one-time tokens.',
    });
  }

  return sub;
};

/**
 * Atomically deducts 1 token for a successful customer queue registration.
 *
 * Rules:
 * - 1 successful registration = exactly 1 token.
 * - Deducts from monthly subscription allowance first, then extra purchased tokens.
 * - Concurrent requests cannot consume more tokens than available (atomic MongoDB conditional updates).
 * - If total available tokens is 0, registration is blocked.
 */
export const deductRegistrationToken = async (organizationId, referenceInfo = {}) => {
  // Ensure subscription exists
  const currentSub = await getOrCreateSubscription(organizationId);

  // Check subscription status
  if (currentSub.subscriptionStatus !== SUBSCRIPTION_STATUS.ACTIVE) {
    return {
      success: false,
      blocked: true,
      limitReached: false,
      status: currentSub.subscriptionStatus,
      message: `Organization subscription is currently ${currentSub.subscriptionStatus}. Queue registrations are disabled.`,
    };
  }

  const prevSubRemaining = currentSub.subscriptionTokensRemaining;
  const prevExtra = currentSub.extraPurchasedTokens;
  const prevTotal = prevSubRemaining + prevExtra;

  if (prevTotal <= 0) {
    return {
      success: false,
      limitReached: true,
      totalAvailable: 0,
      message:
        'Organization token limit reached. All available tokens have been consumed. Please upgrade your subscription or purchase extra tokens.',
    };
  }

  let updatedSub = null;
  let tokenSource = null;

  // 1. Try deducting from monthly subscription tokens first
  if (prevSubRemaining > 0) {
    updatedSub = await OrganizationSubscription.findOneAndUpdate(
      {
        organizationId,
        subscriptionStatus: SUBSCRIPTION_STATUS.ACTIVE,
        subscriptionTokensRemaining: { $gt: 0 },
      },
      {
        $inc: {
          subscriptionTokensRemaining: -1,
          subscriptionTokensUsed: 1,
        },
      },
      { new: true }
    );

    if (updatedSub) {
      tokenSource = 'subscription_allowance';
    }
  }

  // 2. If subscription tokens were exhausted, deduct from extra purchased tokens
  if (!updatedSub) {
    updatedSub = await OrganizationSubscription.findOneAndUpdate(
      {
        organizationId,
        subscriptionStatus: SUBSCRIPTION_STATUS.ACTIVE,
        subscriptionTokensRemaining: 0,
        extraPurchasedTokens: { $gt: 0 },
      },
      {
        $inc: {
          extraPurchasedTokens: -1,
        },
      },
      { new: true }
    );

    if (updatedSub) {
      tokenSource = 'extra_purchased_tokens';
    }
  }

  // If both atomic attempts failed, tokens were consumed by concurrent requests
  if (!updatedSub) {
    return {
      success: false,
      limitReached: true,
      totalAvailable: 0,
      message:
        'Organization token limit reached. All available tokens have been consumed. Please upgrade your subscription or purchase extra tokens.',
    };
  }

  const newSubRemaining = updatedSub.subscriptionTokensRemaining;
  const newExtra = updatedSub.extraPurchasedTokens;
  const newTotal = newSubRemaining + newExtra;

  // Record audit transaction
  const tx = await TokenTransaction.create({
    organizationId,
    transactionType: TOKEN_TRANSACTION_TYPES.USAGE_DEDUCTION,
    tokenAmount: -1,
    tokenSource,
    previousBalance: {
      subscriptionRemaining: prevSubRemaining,
      extraPurchased: prevExtra,
      total: prevTotal,
    },
    updatedBalance: {
      subscriptionRemaining: newSubRemaining,
      extraPurchased: newExtra,
      total: newTotal,
    },
    referenceId: referenceInfo.tokenId ? String(referenceInfo.tokenId) : '',
    description: referenceInfo.customerName
      ? `Queue registration for ${referenceInfo.customerName} (Service: ${referenceInfo.serviceName || 'General'})`
      : 'Customer queue registration token deduction',
  });

  // Check usage alerts (75%, 90%, 100%)
  await checkAndDispatchUsageAlerts(updatedSub, organizationId);

  return {
    success: true,
    source: tokenSource,
    remainingTotal: newTotal,
    subscriptionRemaining: newSubRemaining,
    extraPurchasedTokens: newExtra,
    transactionId: tx._id,
  };
};

/**
 * Helper: checks 75%, 90%, 100% usage thresholds and sends notifications without duplicates.
 */
const checkAndDispatchUsageAlerts = async (sub, organizationId) => {
  try {
    const org = await Organization.findById(organizationId);
    if (!org || !org.adminId) return;

    const totalAllowance = sub.monthlyTokenAllowance || 500;
    const used = sub.subscriptionTokensUsed || 0;
    const remaining = sub.totalAvailableTokens;
    const usagePct = (used / totalAllowance) * 100;

    let alertTriggered = null;

    const [adminUser] = await Promise.all([User.findById(org.adminId)]);
    if (!adminUser) return;

    if (remaining === 0 && !sub.usageAlertsSent?.p100) {
      alertTriggered = 'p100';
      notifyUsageLimitReached(org, adminUser, sub, 100).catch((e) =>
        console.error('[TokenWallet] Error notifying 100% usage limit:', e.message)
      );
      emitToUser(org.adminId.toString(), 'subscription:limit_reached', { remaining: 0 });
    } else if (usagePct >= 90 && !sub.usageAlertsSent?.p90 && remaining > 0) {
      alertTriggered = 'p90';
      notifyUsageLimitReached(org, adminUser, sub, 90).catch((e) =>
        console.error('[TokenWallet] Error notifying 90% usage limit:', e.message)
      );
    } else if (usagePct >= 75 && !sub.usageAlertsSent?.p75 && remaining > 0) {
      alertTriggered = 'p75';
      const notif = await Notification.create({
        userId: org.adminId,
        title: 'ℹ️ Token Usage Alert (75% Consumed)',
        message: `Your organization has used 75% of its monthly token allowance (${used}/${totalAllowance}). Consider upgrading if you expect high traffic.`,
        type: 'system',
        link: '/org-admin/subscription',
      });
      emitToUser(org.adminId.toString(), 'notification:new', notif);
    }

    if (alertTriggered) {
      await OrganizationSubscription.updateOne(
        { _id: sub._id },
        { $set: { [`usageAlertsSent.${alertTriggered}`]: true } }
      );
    }
  } catch (err) {
    console.error('Error dispatching usage alerts:', err);
  }
};

/**
 * Activates or upgrades an organization's subscription plan following verified payment.
 *
 * Rules:
 * - Allocates new monthly token allowance.
 * - Resets monthly used tokens to 0 and sets subscriptionTokensRemaining to the new allowance.
 * - Extra purchased tokens carry forward and are NEVER removed!
 * - Sets renewalDate to 30 days from now.
 * - Resets usage alert flags for the new billing cycle.
 */
export const upgradeSubscriptionPlan = async (
  organizationId,
  planIdentifier,
  paymentDetails,
  performedBy = null
) => {
  let plan = null;
  if (mongoose.Types.ObjectId.isValid(planIdentifier)) {
    plan = await SubscriptionPlan.findById(planIdentifier);
  }
  if (!plan) {
    plan = await SubscriptionPlan.findOne({
      $or: [{ planId: String(planIdentifier).toLowerCase() }, { name: planIdentifier }],
    });
  }
  if (!plan) {
    const fallback = getPricingPlan(planIdentifier);
    if (fallback) {
      plan = fallback;
    }
  }

  if (!plan || (plan.planId === 'free' && plan.id === 'free')) {
    throw new Error('Invalid plan selected for upgrade.');
  }

  const currentSub = await getOrCreateSubscription(organizationId);

  const prevSubRemaining = currentSub.subscriptionTokensRemaining;
  const prevExtra = currentSub.extraPurchasedTokens;
  const prevTotal = prevSubRemaining + prevExtra;

  // Archive current period in SubscriptionHistory
  await SubscriptionHistory.create({
    organizationId,
    planRef: plan._id || null,
    planName: currentSub.planName,
    planId: currentSub.planId,
    action: 'UPGRADE',
    tokenAllowance: currentSub.monthlyTokenAllowance,
    tokensConsumedInPeriod: currentSub.subscriptionTokensUsed,
    amount: paymentDetails.amount || plan.price,
    periodStart: currentSub.lastBillingCycleStart || currentSub.subscriptionStartDate,
    periodEnd: new Date(),
    paymentId: paymentDetails.razorpayPaymentId || '',
    performedBy,
    notes: `Upgraded to ${plan.displayName || plan.name} (₹${plan.price}/mo). Extra tokens preserved: ${prevExtra}.`,
  });

  // Calculate new renewal date: 30 days from now
  const renewalDate = new Date();
  renewalDate.setDate(renewalDate.getDate() + 30);

  // Update subscription
  currentSub.planRef = plan._id || null;
  currentSub.planId = plan.planId || plan.id || 'custom';
  currentSub.planName = plan.name;
  currentSub.subscriptionStatus = SUBSCRIPTION_STATUS.ACTIVE;
  currentSub.monthlyTokenAllowance = plan.tokenLimit;
  currentSub.subscriptionTokensUsed = 0;
  currentSub.subscriptionTokensRemaining = plan.tokenLimit;
  // extraPurchasedTokens remains untouched!
  currentSub.renewalDate = renewalDate;
  currentSub.lastBillingCycleStart = new Date();
  currentSub.lastPaymentId = paymentDetails.razorpayPaymentId || null;
  currentSub.lastPaymentAmount = paymentDetails.amount || plan.price;
  currentSub.usageAlertsSent = { p75: false, p90: false, p100: false };

  await currentSub.save();

  const newTotal = plan.tokenLimit + currentSub.extraPurchasedTokens;

  // Log allocation transaction
  await TokenTransaction.create({
    organizationId,
    transactionType: TOKEN_TRANSACTION_TYPES.SUBSCRIPTION_ALLOCATION,
    tokenAmount: plan.tokenLimit,
    tokenSource: 'subscription_allowance',
    previousBalance: {
      subscriptionRemaining: prevSubRemaining,
      extraPurchased: prevExtra,
      total: prevTotal,
    },
    updatedBalance: {
      subscriptionRemaining: plan.tokenLimit,
      extraPurchased: currentSub.extraPurchasedTokens,
      total: newTotal,
    },
    referenceId: paymentDetails.razorpayPaymentId || 'PLAN_UPGRADE',
    description: `Activated ${plan.displayName} subscription: ${plan.tokenLimit.toLocaleString()} monthly tokens allocated.`,
  });

  // Notify organization admin
  const org = await Organization.findById(organizationId);
  if (org && org.adminId) {
    const notif = await Notification.create({
      userId: org.adminId,
      title: '🎉 Subscription Upgraded!',
      message: `Your organization is now on the ${plan.displayName}. ${plan.tokenLimit.toLocaleString()} tokens allocated for this billing cycle.`,
      type: 'system',
      link: '/org-admin/subscription',
    });
    emitToUser(org.adminId.toString(), 'notification:new', notif);
  }

  return currentSub;
};

/**
 * Adds purchased extra tokens to the organization's wallet.
 *
 * Rules:
 * - Extra tokens carry forward until consumed.
 * - Monthly renewals do not remove extra tokens.
 */
export const addExtraTokens = async (organizationId, packageId, paymentDetails) => {
  const pkg = getExtraTokenPackage(packageId);
  if (!pkg) {
    throw new Error('Invalid extra token package selected.');
  }

  const currentSub = await getOrCreateSubscription(organizationId);

  const prevSubRemaining = currentSub.subscriptionTokensRemaining;
  const prevExtra = currentSub.extraPurchasedTokens;
  const prevTotal = prevSubRemaining + prevExtra;

  // Increment extra tokens atomically
  const updatedSub = await OrganizationSubscription.findOneAndUpdate(
    { organizationId },
    {
      $inc: { extraPurchasedTokens: pkg.tokens },
      $set: {
        lastPaymentId: paymentDetails.razorpayPaymentId || null,
        lastPaymentAmount: paymentDetails.amount || pkg.price,
        // Reset 100% alert if it was triggered and tokens are now positive
        'usageAlertsSent.p100': false,
      },
    },
    { new: true }
  );

  const newTotal = updatedSub.subscriptionTokensRemaining + updatedSub.extraPurchasedTokens;

  // Log transaction
  await TokenTransaction.create({
    organizationId,
    transactionType: TOKEN_TRANSACTION_TYPES.EXTRA_TOKEN_PURCHASE,
    tokenAmount: pkg.tokens,
    tokenSource: 'extra_purchased_tokens',
    previousBalance: {
      subscriptionRemaining: prevSubRemaining,
      extraPurchased: prevExtra,
      total: prevTotal,
    },
    updatedBalance: {
      subscriptionRemaining: updatedSub.subscriptionTokensRemaining,
      extraPurchased: updatedSub.extraPurchasedTokens,
      total: newTotal,
    },
    referenceId: paymentDetails.razorpayPaymentId || 'EXTRA_PURCHASE',
    description: `Purchased ${pkg.displayName} for ₹${pkg.price}. Added to extra tokens balance.`,
  });

  // Notify organization admin
  const org = await Organization.findById(organizationId);
  if (org && org.adminId) {
    const notif = await Notification.create({
      userId: org.adminId,
      title: '✅ Extra Tokens Added!',
      message: `${pkg.tokens.toLocaleString()} extra tokens have been successfully credited to your account.`,
      type: 'system',
      link: '/org-admin/subscription',
    });
    emitToUser(org.adminId.toString(), 'notification:new', notif);
  }

  return updatedSub;
};

/**
 * Super Admin: assigns custom enterprise token limit and pricing.
 */
export const assignEnterprisePlan = async (
  organizationId,
  { customTokens, customPrice, notes },
  superAdminUser
) => {
  if (!customTokens || customTokens < 1) {
    throw new Error('Valid token allowance is required for Enterprise plan.');
  }

  const currentSub = await getOrCreateSubscription(organizationId);

  const prevSubRemaining = currentSub.subscriptionTokensRemaining;
  const prevExtra = currentSub.extraPurchasedTokens;
  const prevTotal = prevSubRemaining + prevExtra;

  // Archive history
  await SubscriptionHistory.create({
    organizationId,
    planName: 'Enterprise',
    planId: 'enterprise',
    action: 'ENTERPRISE_CUSTOM',
    tokenAllowance: customTokens,
    tokensConsumedInPeriod: currentSub.subscriptionTokensUsed,
    amount: customPrice || 0,
    periodStart: new Date(),
    performedBy: superAdminUser._id,
    notes: notes || 'Super Admin enterprise custom allocation.',
  });

  const renewalDate = new Date();
  renewalDate.setDate(renewalDate.getDate() + 30);

  currentSub.planId = 'enterprise';
  currentSub.planName = 'Enterprise';
  currentSub.subscriptionStatus = SUBSCRIPTION_STATUS.ACTIVE;
  currentSub.monthlyTokenAllowance = Number(customTokens);
  currentSub.subscriptionTokensUsed = 0;
  currentSub.subscriptionTokensRemaining = Number(customTokens);
  currentSub.isCustomEnterprise = true;
  currentSub.customPrice = customPrice ? Number(customPrice) : null;
  currentSub.customNotes = notes || '';
  currentSub.renewalDate = renewalDate;
  currentSub.lastBillingCycleStart = new Date();
  currentSub.usageAlertsSent = { p75: false, p90: false, p100: false };

  await currentSub.save();

  const newTotal = Number(customTokens) + currentSub.extraPurchasedTokens;

  // Log transaction
  await TokenTransaction.create({
    organizationId,
    transactionType: TOKEN_TRANSACTION_TYPES.SUBSCRIPTION_ALLOCATION,
    tokenAmount: Number(customTokens),
    tokenSource: 'subscription_allowance',
    previousBalance: {
      subscriptionRemaining: prevSubRemaining,
      extraPurchased: prevExtra,
      total: prevTotal,
    },
    updatedBalance: {
      subscriptionRemaining: Number(customTokens),
      extraPurchased: currentSub.extraPurchasedTokens,
      total: newTotal,
    },
    referenceId: `ENTERPRISE_${superAdminUser._id}`,
    description: `Super Admin allocated Enterprise plan with ${Number(customTokens).toLocaleString()} monthly tokens.`,
  });

  return currentSub;
};

/**
 * Super Admin: changes subscription status (suspend, reactivate).
 */
export const updateSubscriptionStatus = async (
  organizationId,
  newStatus,
  reason,
  superAdminUser
) => {
  if (!Object.values(SUBSCRIPTION_STATUS).includes(newStatus)) {
    throw new Error('Invalid subscription status.');
  }

  const sub = await getOrCreateSubscription(organizationId);
  sub.subscriptionStatus = newStatus;
  await sub.save();

  await SubscriptionHistory.create({
    organizationId,
    planName: sub.planName,
    planId: sub.planId,
    action: newStatus === SUBSCRIPTION_STATUS.SUSPENDED ? 'SUSPEND' : 'REACTIVATE',
    tokenAllowance: sub.monthlyTokenAllowance,
    tokensConsumedInPeriod: sub.subscriptionTokensUsed,
    amount: 0,
    periodStart: new Date(),
    performedBy: superAdminUser._id,
    notes: reason || `Super Admin updated status to ${newStatus}.`,
  });

  return sub;
};
