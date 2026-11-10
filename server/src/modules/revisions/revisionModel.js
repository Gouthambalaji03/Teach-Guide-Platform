import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    contributionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contribution',
      required: true,
      index: true
    },
    version: {
      type: Number,
      required: true
    },
    contentJson: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      default: () => ({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: []
          }
        ]
      })
    },
    plainTextIndex: {
      type: String,
      default: ''
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    submittedAt: {
      type: Date,
      default: null
    },
    contentHash: {
      type: String,
      default: ''
    },
    mediaRefs: [
      {
        type: String
      }
    ],
    isImmutable: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

revisionSchema.index({ contributionId: 1, version: 1 }, { unique: true });

export const Revision = mongoose.model('Revision', revisionSchema);
