import mongoose from 'mongoose';
import { ORG_STATUS } from '../config/constants.js';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      required: true,
      default: 'Healthcare',
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
    email: {
      type: String,
      required: [true, 'Official email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
      index: true,
    },
    state: {
      type: String,
      default: '',
    },
    pincode: {
      type: String,
      default: '',
    },
    // GeoJSON Point location for geospatial queries (sparse index: omitted when coordinates absent)
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: undefined,
      },
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(ORG_STATUS),
      default: ORG_STATUS.PENDING,
      index: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    operatingHours: {
      type: String,
      default: '9:00 AM - 5:00 PM',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to synchronize coordinates & GeoJSON Point
organizationSchema.pre('save', function (next) {
  if (
    this.latitude !== undefined &&
    this.longitude !== undefined &&
    this.latitude !== null &&
    this.longitude !== null
  ) {
    const lat = Number(this.latitude);
    const lng = Number(this.longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      this.location = {
        type: 'Point',
        coordinates: [lng, lat], // GeoJSON order: [longitude, latitude]
      };
      this.latitude = lat;
      this.longitude = lng;
    }
  } else if (
    this.location &&
    Array.isArray(this.location.coordinates) &&
    this.location.coordinates.length === 2
  ) {
    this.longitude = this.location.coordinates[0];
    this.latitude = this.location.coordinates[1];
  } else {
    // Prevent empty GeoJSON { type: 'Point' } without coordinates from failing 2dsphere index extraction
    this.location = undefined;
  }
  next();
});

// Geospatial 2dsphere index for nearby discovery
organizationSchema.index({ location: '2dsphere' }, { sparse: true });

export default mongoose.model('Organization', organizationSchema);
