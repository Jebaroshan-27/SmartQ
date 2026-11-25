import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    estimatedDurationMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 480,
    },
    tokenPrefix: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'TQ',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    branches: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
      },
    ],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Service', serviceSchema);
