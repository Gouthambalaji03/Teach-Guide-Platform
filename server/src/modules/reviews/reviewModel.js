import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    contributionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contribution',
      required: true,
      index: true
    },
    revisionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Revision',
      required: true,
      index: true
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    decision: {
      type: String,
      enum: ['approved', 'rejected', 'changes_requested', 'comment'],
      required: true
    },
    comments: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

reviewSchema.index({ contributionId: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
