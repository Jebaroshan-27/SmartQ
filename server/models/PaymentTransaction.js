import mongoose from 'mongoose';
import { PAYMENT_TYPES, PAYMENT_STATUS } from '../config/pricingPlans.js';

const paymentTransactionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    razorpaySignature: {
      type: String,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentType: {
      type: String,
      required: true,
      enum: Object.values(PAYMENT_TYPES),
      index: true,
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.CREATED,
      index: true,
    },
    planName: {
      type: String,
      default: null,
    },
    planId: {
      type: String,
      default: null,
    },
    extraTokenPackageId: {
      type: String,
      default: null,
    },
    extraTokens: {
      type: Number,
      default: 0,
    },
    failureReason: {
      type: String,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentTransactionSchema.index({ organizationId: 1, createdAt: -1 });

export default mongoose.model('PaymentTransaction', paymentTransactionSchema);
