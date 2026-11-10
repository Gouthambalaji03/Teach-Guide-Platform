import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      trim: true
    },
    order: {
      type: Number,
      required: true,
      default: 1
    },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    isCourseLevel: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ['draft', 'in_progress', 'complete'],
      default: 'in_progress'
    }
  },
  {
    timestamps: true
  }
);

chapterSchema.index({ subjectId: 1, order: 1 });
chapterSchema.index({ subjectId: 1, slug: 1 }, { unique: true });

export const Chapter = mongoose.model('Chapter', chapterSchema);
