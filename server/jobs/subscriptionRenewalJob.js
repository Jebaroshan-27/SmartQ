import OrganizationSubscription from '../models/OrganizationSubscription.js';
import SubscriptionHistory from '../models/SubscriptionHistory.js';
import TokenTransaction from '../models/TokenTransaction.js';
import Notification from '../models/Notification.js';
import Organization from '../models/Organization.js';
import {
  SUBSCRIPTION_STATUS,
  TOKEN_TRANSACTION_TYPES,
  getPricingPlan,
} from '../config/pricingPlans.js';
import { emitToUser } from '../sockets/socketHandler.js';

/**
 * Scheduled job that runs to process monthly renewals for paid subscriptions.
 *
 * Rules:
 * - Free plans NEVER reset! Free 500 tokens are one-time only.
 * - Paid subscriptions that have reached or passed their renewalDate are checked.
 * - Unused monthly tokens expire and are reset.
 * - Extra purchased tokens carry forward and are preserved completely.
 * - New monthly allowance is allocated.
 * - renewalDate is updated to +30 days.
 */
export const runSubscriptionRenewalCycle = async () => {
  try {
    const now = new Date();

    // Find paid subscriptions whose renewalDate <= now and status is active
    const expiringSubscriptions = await OrganizationSubscription.find({
      planId: { $ne: 'free' },
      subscriptionStatus: SUBSCRIPTION_STATUS.ACTIVE,
      renewalDate: { $lte: now, $ne: null },
    });

    if (expiringSubscriptions.length === 0) {
      return { processed: 0 };
    }

    let processedCount = 0;

    for (const sub of expiringSubscriptions) {
      try {
        const plan = getPricingPlan(sub.planId);
        const allowance = sub.isCustomEnterprise
          ? sub.monthlyTokenAllowance
          : plan?.tokenLimit || sub.monthlyTokenAllowance;

        const prevSubRemaining = sub.subscriptionTokensRemaining;
        const prevExtra = sub.extraPurchasedTokens;
        const prevTotal = prevSubRemaining + prevExtra;

        // Archive previous period in SubscriptionHistory
        await SubscriptionHistory.create({
          organizationId: sub.organizationId,
          planName: sub.planName,
          planId: sub.planId,
          action: 'RENEWAL',
          tokenAllowance: sub.monthlyTokenAllowance,
          tokensConsumedInPeriod: sub.subscriptionTokensUsed,
          amount: sub.lastPaymentAmount || 0,
          periodStart: sub.lastBillingCycleStart || sub.subscriptionStartDate,
          periodEnd: now,
          notes: `Monthly renewal cycle. Unused monthly tokens expired: ${prevSubRemaining}. Extra tokens retained: ${prevExtra}.`,
        });

        // If there were unused monthly tokens, log their expiration
        if (prevSubRemaining > 0) {
          await TokenTransaction.create({
            organizationId: sub.organizationId,
            transactionType: TOKEN_TRANSACTION_TYPES.MONTHLY_EXPIRED_RESET,
            tokenAmount: -prevSubRemaining,
            tokenSource: 'subscription_allowance',
            previousBalance: {
              subscriptionRemaining: prevSubRemaining,
              extraPurchased: prevExtra,
              total: prevTotal,
            },
            updatedBalance: {
              subscriptionRemaining: 0,
              extraPurchased: prevExtra,
              total: prevExtra,
            },
            referenceId: `EXPIRED_${now.toISOString().split('T')[0]}`,
            description: `Monthly billing cycle ended: ${prevSubRemaining} unused monthly subscription tokens expired.`,
          });
        }

        // Advance renewal date by 30 days
        const nextRenewal = new Date(now);
        nextRenewal.setDate(nextRenewal.getDate() + 30);

        sub.subscriptionTokensUsed = 0;
        sub.subscriptionTokensRemaining = allowance;
        // extraPurchasedTokens is preserved!
        sub.renewalDate = nextRenewal;
        sub.lastBillingCycleStart = now;
        sub.usageAlertsSent = { p75: false, p90: false, p100: false };

        await sub.save();

        const newTotal = allowance + sub.extraPurchasedTokens;

        // Log new monthly allowance
        await TokenTransaction.create({
          organizationId: sub.organizationId,
          transactionType: TOKEN_TRANSACTION_TYPES.SUBSCRIPTION_ALLOCATION,
          tokenAmount: allowance,
          tokenSource: 'subscription_allowance',
          previousBalance: {
            subscriptionRemaining: 0,
            extraPurchased: prevExtra,
            total: prevExtra,
          },
          updatedBalance: {
            subscriptionRemaining: allowance,
            extraPurchased: sub.extraPurchasedTokens,
            total: newTotal,
          },
          referenceId: `CYCLE_RENEWAL_${now.toISOString().split('T')[0]}`,
          description: `New monthly billing cycle started: ${allowance.toLocaleString()} monthly subscription tokens allocated.`,
        });

        // Notify organization admin
        const org = await Organization.findById(sub.organizationId);
        if (org && org.adminId) {
          const notif = await Notification.create({
            userId: org.adminId,
            title: '🔄 Monthly Tokens Renewed',
            message: `Your monthly token allowance of ${allowance.toLocaleString()} tokens has been refreshed for the new billing cycle.`,
            type: 'system',
            link: '/org-admin/subscription',
          });
          emitToUser(org.adminId.toString(), 'notification:new', notif);
        }

        processedCount++;
      } catch (subErr) {
        console.error(`Error processing renewal for subscription ${sub._id}:`, subErr);
      }
    }

    return { processed: processedCount };
  } catch (err) {
    console.error('Error running subscription renewal cycle:', err);
    return { error: err.message };
  }
};

/**
 * Initializes the recurring timer (runs every 6 hours and immediately on server startup)
 */
export const initSubscriptionScheduler = () => {
  // Run once shortly after startup (after DB is connected)
  setTimeout(() => {
    runSubscriptionRenewalCycle();
  }, 10000);

  // Repeat every 6 hours
  const INTERVAL_MS = 6 * 60 * 60 * 1000;
  setInterval(() => {
    runSubscriptionRenewalCycle();
  }, INTERVAL_MS);
};
