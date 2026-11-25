import mongoose from 'mongoose';
import { SUBSCRIPTION_STATUS } from '../config/pricingPlans.js';

const organizationSubscriptionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      unique: true,
      index: true,
    },
    planRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubscriptionPlan',
      default: null,
      index: true,
    },
    planId: {
      type: String,
      required: true,
      default: 'free',
      index: true,
    },
    planName: {
      type: String,
      required: true,
      default: 'Free',
    },
    subscriptionStatus: {
      type: String,
      required: true,
      enum: Object.values(SUBSCRIPTION_STATUS),
      default: SUBSCRIPTION_STATUS.ACTIVE,
      index: true,
    },
    monthlyTokenAllowance: {
      type: Number,
      required: true,
      default: 500,
    },
    subscriptionTokensUsed: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    subscriptionTokensRemaining: {
      type: Number,
      required: true,
      default: 500,
      min: 0,
    },
    extraPurchasedTokens: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    freeTokensAllocated: {
      type: Boolean,
      default: true,
    },
    subscriptionStartDate: {
      type: Date,
      default: Date.now,
    },
    renewalDate: {
      type: Date,
      default: null,
      index: true,
    },
    lastBillingCycleStart: {
      type: Date,
      default: Date.now,
    },
    lastPaymentId: {
      type: String,
      default: null,
    },
    lastPaymentAmount: {
      type: Number,
      default: 0,
    },
    isCustomEnterprise: {
      type: Boolean,
      default: false,
    },
    customPrice: {
      type: Number,
      default: null,
    },
    customNotes: {
      type: String,
      default: '',
    },
    usageAlertsSent: {
      p75: { type: Boolean, default: false },
      p90: { type: Boolean, default: false },
      p100: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: total available tokens for booking
organizationSubscriptionSchema.virtual('totalAvailableTokens').get(function () {
  return (this.subscriptionTokensRemaining || 0) + (this.extraPurchasedTokens || 0);
});

// Virtual: usage percentage of the monthly subscription allowance
organizationSubscriptionSchema.virtual('usagePercentage').get(function () {
  if (!this.monthlyTokenAllowance || this.monthlyTokenAllowance === 0) return 0;
  const pct = (this.subscriptionTokensUsed / this.monthlyTokenAllowance) * 100;
  return Math.min(100, Math.round(pct * 10) / 10);
});

export default mongoose.model('OrganizationSubscription', organizationSubscriptionSchema);
