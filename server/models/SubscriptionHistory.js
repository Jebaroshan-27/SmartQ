import mongoose from 'mongoose';

const subscriptionHistorySchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    planRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubscriptionPlan',
      default: null,
    },
    planName: {
      type: String,
      required: true,
    },
    planId: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'INITIAL_FREE',
        'UPGRADE',
        'RENEWAL',
        'EXPIRY',
        'ENTERPRISE_CUSTOM',
        'SUSPEND',
        'REACTIVATE',
      ],
      index: true,
    },
    tokenAllowance: {
      type: Number,
      required: true,
    },
    tokensConsumedInPeriod: {
      type: Number,
      default: 0,
    },
    amount: {
      type: Number,
      default: 0,
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      default: null,
    },
    paymentId: {
      type: String,
      default: null,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

subscriptionHistorySchema.index({ organizationId: 1, createdAt: -1 });

export default mongoose.model('SubscriptionHistory', subscriptionHistorySchema);
