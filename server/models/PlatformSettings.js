import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema(
  {
    platformName: {
      type: String,
      default: 'SmartQ Platform',
    },
    supportEmail: {
      type: String,
      default: 'support@smartq.io',
    },
    contactPhone: {
      type: String,
      default: '+91 98765 43210',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata (IST)',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    defaultTokenPrefix: {
      type: String,
      default: 'TQ',
    },
    maxTokensPerDay: {
      type: Number,
      default: 500,
    },
    allowGuestBrowsing: {
      type: Boolean,
      default: true,
    },
    sessionTimeoutMinutes: {
      type: Number,
      default: 60,
    },
    superAdminInitialized: {
      type: Boolean,
      default: false,
    },
    configuredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('PlatformSettings', platformSettingsSchema);
