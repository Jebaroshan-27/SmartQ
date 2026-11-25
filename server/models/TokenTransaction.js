import mongoose from 'mongoose';
import { TOKEN_TRANSACTION_TYPES } from '../config/pricingPlans.js';

const tokenTransactionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      required: true,
      enum: Object.values(TOKEN_TRANSACTION_TYPES),
      index: true,
    },
    tokenAmount: {
      type: Number,
      required: true,
    },
    tokenSource: {
      type: String,
      required: true,
      enum: ['free_tokens', 'subscription_allowance', 'extra_purchased_tokens', 'all'],
    },
    previousBalance: {
      subscriptionRemaining: { type: Number, required: true },
      extraPurchased: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    updatedBalance: {
      subscriptionRemaining: { type: Number, required: true },
      extraPurchased: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    referenceId: {
      type: String,
      default: '',
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

tokenTransactionSchema.index({ organizationId: 1, createdAt: -1 });

export default mongoose.model('TokenTransaction', tokenTransactionSchema);
