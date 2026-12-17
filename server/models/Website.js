import mongoose from 'mongoose';

const websiteSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Website name is required.'],
      trim: true,
      maxlength: [60, 'Website name must be 60 characters or fewer.'],
    },
    url: {
      type: String,
      required: [true, 'Website URL is required.'],
      unique: true,
      trim: true,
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
  },
  { timestamps: true }
);

export default mongoose.model('Website', websiteSchema);
