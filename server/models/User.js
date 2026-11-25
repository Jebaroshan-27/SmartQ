import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { USER_ROLES } from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    password: {
      type: String,
      required: function () {
        return this.authProvider === 'local';
      },
      select: false, // Don't return password hash by default
    },
    googleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
    profilePicture: {
      type: String,
      default: '',
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isProfileComplete: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.CUSTOMER,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      default: null,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
      index: true,
    },
    counterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Counter',
      default: null,
    },
    avatar: {
      type: String,
      default: '',
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    refreshToken: {
      type: String,
      select: false,
    },
    notificationPreferences: {
      // Customer preferences
      emailBookingConfirmation: { type: Boolean, default: true },
      emailQueueUpdates: { type: Boolean, default: true },
      emailTurnApproaching: { type: Boolean, default: true },
      emailBookingCancelled: { type: Boolean, default: true },

      // Organization Admin preferences
      emailNewBooking: { type: Boolean, default: true },
      emailCancellationAlert: { type: Boolean, default: true },
      emailDailySummary: { type: Boolean, default: true },
      emailUsageLimitAlert: { type: Boolean, default: true },

      // Super Admin preferences
      emailOrgRegistration: { type: Boolean, default: true },
      emailOrgApproval: { type: Boolean, default: true },
      emailSystemAlert: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save password hashing hook
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  // If password is already a valid bcrypt hash, do not hash it again!
  const isAlreadyHashed =
    (this.password.startsWith('$2a$') ||
      this.password.startsWith('$2b$') ||
      this.password.startsWith('$2y$')) &&
    this.password.length === 60;
  if (isAlreadyHashed) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword || !this.password) {
    return false;
  }
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (err) {
    return false;
  }
};

// Safe JSON serialization (strip password and refresh token)
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  return obj;
};

// Compound index for fast role + status lookups
userSchema.index({ role: 1, status: 1 });

// Atomic DB-level guarantee: at most one Super Admin account may exist on the platform
userSchema.index(
  { role: 1 },
  {
    name: 'unique_super_admin_role',
    unique: true,
    partialFilterExpression: { role: USER_ROLES.SUPER_ADMIN },
  }
);

export default mongoose.model('User', userSchema);
