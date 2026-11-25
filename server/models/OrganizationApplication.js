import mongoose from 'mongoose';
import { ORG_STATUS } from '../config/constants.js';

const organizationApplicationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    applicantName: {
      type: String,
      required: true,
      trim: true,
    },
    applicantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    applicantPhone: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: [ORG_STATUS.PENDING, ORG_STATUS.APPROVED, ORG_STATUS.REJECTED],
      default: ORG_STATUS.PENDING,
      index: true,
    },
    notes: {
      type: String,
      default: '',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('OrganizationApplication', organizationApplicationSchema);
