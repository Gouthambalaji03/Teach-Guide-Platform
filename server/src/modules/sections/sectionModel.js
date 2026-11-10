import mongoose from 'mongoose';

const sectionSchema = new mongoose.Schema(
  {
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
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
    sectionType: {
      type: String,
      required: true,
      default: 'custom'
    },
    order: {
      type: Number,
      required: true,
      default: 1
    },
    required: {
      type: Boolean,
      default: true
    },
    templateConfig: {
      description: { type: String, default: '' },
      guidingQuestions: [{ type: String }],
      defaultTipTapJson: { type: mongoose.Schema.Types.Mixed, default: null }
    }
  },
  {
    timestamps: true
  }
);

sectionSchema.index({ chapterId: 1, order: 1 });
sectionSchema.index({ chapterId: 1, slug: 1 }, { unique: true });

export const Section = mongoose.model('Section', sectionSchema);
