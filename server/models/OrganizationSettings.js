import mongoose from 'mongoose';

const organizationSettingsSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      unique: true,
      index: true,
    },
    tokenPrefix: {
      type: String,
      default: 'TQ',
      uppercase: true,
      trim: true,
    },
    maxTokensPerDay: {
      type: Number,
      default: 500,
    },
    operatingHours: {
      type: String,
      default: '09:00 - 17:00',
    },
    allowOnlineBooking: {
      type: Boolean,
      default: true,
    },
    advanceBookingDays: {
      type: Number,
      default: 3,
    },
    estimatedWaitCalculationMethod: {
      type: String,
      enum: ['average', 'fixed', 'dynamic'],
      default: 'average',
    },
    smsNotificationsEnabled: {
      type: Boolean,
      default: false,
    },
    emailNotificationsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('OrganizationSettings', organizationSettingsSchema);
