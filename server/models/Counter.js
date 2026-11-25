import mongoose from 'mongoose';
import { COUNTER_STATUS } from '../config/constants.js';

const counterSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
      index: true,
    },
    counterNumber: {
      type: String,
      required: [true, 'Counter number or label is required'],
      trim: true,
    },
    name: {
      type: String,
      default: '',
    },
    currentStaffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    currentServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    currentTokenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Token',
      default: null,
    },
    activeTokenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Token',
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(COUNTER_STATUS),
      default: COUNTER_STATUS.OPEN,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Counter', counterSchema);
