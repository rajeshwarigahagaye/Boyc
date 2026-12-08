import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    trim: true,
    default: 'Untitled',
    maxlength: 120
  },
  title: {
    type: String,
    trim: true
  },
  imageUrl: {
    type: String,
    default: '',
    maxlength: 2048
  },
  genre: {
    type: String,
    trim: true,
    default: 'Not specified',
    maxlength: 100
  },
  dramaOrigin: {
    type: String,
    trim: true,
    default: 'Not specified',
    maxlength: 100
  },
  numberOfEP: {
    type: Number,
    min: 1
  },
  description: {
    type: String,
    maxlength: 500,
    default: ''
  },
  yourPOV: {
    type: String,
    maxlength: 1000,
    default: ''
  },
  reviewText: {
    type: String
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  },
  watchStatus: {
    type: String,
    enum: ['watching', 'completed', 'dropped', 'plan_to_watch'],
    default: 'completed'
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  rewatchCount: {
    type: Number,
    default: 0,
    min: 0
  },
  watchedEpisodes: {
    type: Number,
    default: 0,
    min: 0
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  requestId: {
    type: String,
    maxlength: 100
  }
}, { timestamps: true });

// Virtual to handle both old and new field names
reviewSchema.virtual('displayName').get(function() {
  return this.name || this.title || 'Untitled';
});

reviewSchema.virtual('displayReview').get(function() {
  return this.yourPOV || this.reviewText || '';
});

// Pre-save hook to keep legacy field names compatible with existing records.
reviewSchema.pre('save', function(next) {
  if (!this.name && this.title) {
    this.name = this.title;
  }
  if (!this.yourPOV && this.reviewText) {
    this.yourPOV = this.reviewText;
  }
  next();
});

reviewSchema.index({ userId: 1, timestamp: -1 });
reviewSchema.index({ name: 'text', genre: 'text', dramaOrigin: 'text' });
reviewSchema.index(
  { userId: 1, requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } }
);

export default mongoose.model('Review', reviewSchema);
