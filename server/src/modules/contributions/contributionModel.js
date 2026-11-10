import mongoose from 'mongoose';
import { WORKFLOW_STATUS } from '../../../../shared/constants/workflow.js';

const contributionSchema = new mongoose.Schema(
  {
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
      index: true
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    collaboratorIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    currentDraftRevision: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Revision',
      default: null
    },
    currentApprovedRevision: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Revision',
      default: null
    },
    workflowStatus: {
      type: String,
      enum: Object.values(WORKFLOW_STATUS),
      default: WORKFLOW_STATUS.DRAFT,
      index: true
    }
  },
  {
    timestamps: true
  }
);

contributionSchema.index({ sectionId: 1, workflowStatus: 1 });

export const Contribution = mongoose.model('Contribution', contributionSchema);
