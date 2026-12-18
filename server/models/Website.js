import mongoose from 'mongoose';

const websiteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Website name is required.'],
      trim: true,
      maxlength: [60, 'Website name must be 60 characters or fewer.'],
    },
    url: {
      type: String,
      required: [true, 'Website URL is required.'],
      trim: true,
    },
    checkIntervalMinutes: {
      type: Number,
      enum: [1, 5, 15],
      default: 5,
    },
    timeoutSeconds: {
      type: Number,
      min: 2,
      max: 30,
      default: 10,
    },
    expectedKeyword: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    alertWebhookUrl: {
      type: String,
      trim: true,
      default: '',
    },
    lastStatus: {
      type: String,
      enum: ['Pending', 'Up', 'Slow', 'Down'],
      default: 'Pending',
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastResponseTime: {
      type: Number,
      default: null,
    },
    lastReason: {
      type: String,
      default: null,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    sslDaysRemaining: {
      type: Number,
      default: null,
    },
    sslExpiresAt: {
      type: Date,
      default: null,
    },
    sslWarning: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

websiteSchema.index({ userId: 1, url: 1 }, { unique: true });

export default mongoose.model('Website', websiteSchema);
