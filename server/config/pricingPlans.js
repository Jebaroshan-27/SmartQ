/**
 * SmartQ Strictly Usage-Based Pricing Plans & Extra Token Packages
 *
 * Rules:
 * - SmartQ follows a strictly usage-based pricing model.
 * - Every organization receives access to ALL features.
 * - No feature-based pricing or restrictions.
 * - 1 successful customer queue registration = 1 token.
 * - Free tokens (500) are one-time only and NEVER reset monthly.
 * - Monthly subscription tokens do NOT carry forward (expire at end of billing cycle).
 * - Extra purchased tokens ALWAYS carry forward until consumed.
 * - Deduct subscription tokens first, then extra purchased tokens.
 */

export const PRICING_PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    displayName: 'Free Plan',
    price: 0,
    billingPeriod: 'one-time',
    tokenLimit: 500,
    isOneTime: true,
    isCustom: false,
    badge: 'Permanent Free Trial',
    description: '500 free tokens provided once upon organization registration.',
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    displayName: 'Starter Plan',
    price: 199,
    billingPeriod: 'monthly',
    tokenLimit: 1000,
    isOneTime: false,
    isCustom: false,
    badge: 'Starter',
    description: '1,000 queue registration tokens per month.',
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    displayName: 'Basic Plan',
    price: 399,
    billingPeriod: 'monthly',
    tokenLimit: 2500,
    isOneTime: false,
    isCustom: false,
    badge: 'Most Popular',
    description: '2,500 queue registration tokens per month.',
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    displayName: 'Growth Plan',
    price: 799,
    billingPeriod: 'monthly',
    tokenLimit: 5000,
    isOneTime: false,
    isCustom: false,
    badge: 'High Volume',
    description: '5,000 queue registration tokens per month.',
  },
  business: {
    id: 'business',
    name: 'Business',
    displayName: 'Business Plan',
    price: 1499,
    billingPeriod: 'monthly',
    tokenLimit: 10000,
    isOneTime: false,
    isCustom: false,
    badge: 'Scale',
    description: '10,000 queue registration tokens per month.',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    displayName: 'Enterprise Plan',
    price: null, // Custom configured by Super Admin
    billingPeriod: 'monthly',
    tokenLimit: null, // Custom configured by Super Admin
    isOneTime: false,
    isCustom: true,
    badge: 'Custom Quota',
    description: 'Custom monthly token allowance tailored for high-volume enterprise operations.',
  },
};

export const EXTRA_TOKEN_PACKAGES = {
  extra_500: {
    id: 'extra_500',
    tokens: 500,
    price: 99,
    displayName: '500 Extra Tokens',
    pricePerToken: '₹0.198',
  },
  extra_1000: {
    id: 'extra_1000',
    tokens: 1000,
    price: 179,
    displayName: '1,000 Extra Tokens',
    pricePerToken: '₹0.179',
  },
  extra_5000: {
    id: 'extra_5000',
    tokens: 5000,
    price: 799,
    displayName: '5,000 Extra Tokens',
    pricePerToken: '₹0.160',
  },
};

export const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  EXPIRED: 'expired',
  CANCELED: 'canceled',
  SUSPENDED: 'suspended',
};

export const TOKEN_TRANSACTION_TYPES = {
  FREE_ALLOCATION: 'FREE_ALLOCATION',
  SUBSCRIPTION_ALLOCATION: 'SUBSCRIPTION_ALLOCATION',
  USAGE_DEDUCTION: 'USAGE_DEDUCTION',
  EXTRA_TOKEN_PURCHASE: 'EXTRA_TOKEN_PURCHASE',
  MONTHLY_EXPIRED_RESET: 'MONTHLY_EXPIRED_RESET',
  ADMIN_ADJUSTMENT: 'ADMIN_ADJUSTMENT',
};

export const PAYMENT_TYPES = {
  SUBSCRIPTION_UPGRADE: 'subscription_upgrade',
  SUBSCRIPTION_RENEWAL: 'subscription_renewal',
  EXTRA_TOKENS: 'extra_tokens',
};

export const PAYMENT_STATUS = {
  CREATED: 'created',
  CAPTURED: 'captured',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const getPricingPlan = (planId) => {
  return PRICING_PLANS[planId?.toLowerCase()] || null;
};

export const getExtraTokenPackage = (packageId) => {
  return EXTRA_TOKEN_PACKAGES[packageId] || null;
};
