import mongoose from 'mongoose';

const checkSchema = new mongoose.Schema({
  websiteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Website',
    required: true,
  },
  status: {
    type: String,
    enum: ['Up', 'Slow', 'Down'],
    required: true,
  },
  statusCode: {
    type: Number,
    default: null,
  },
  responseTime: {
    type: Number,
    required: true,
  },
  reason: {
    type: String,
    default: null,
  },
  keywordMatched: {
    type: Boolean,
    default: null,
  },
  checkedAt: {
    type: Date,
    default: Date.now,
  },
});

checkSchema.index({ websiteId: 1, checkedAt: -1 });

export default mongoose.model('Check', checkSchema);
