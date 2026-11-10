import mongoose from 'mongoose';
import { EXPORT_FORMAT, EXPORT_STATUS } from '../../../../shared/constants/workflow.js';

const manifestItemSchema = new mongoose.Schema(
  {
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
    chapterTitle: { type: String, required: true },
    chapterOrder: { type: Number, required: true },
    sectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    sectionTitle: { type: String, required: true },
    sectionOrder: { type: Number, required: true },
    revisionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Revision', required: true },
    version: { type: Number, required: true }
  },
  { _id: false }
);

const exportSchema = new mongoose.Schema(
  {
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true
    },
    editionTitle: {
      type: String,
      required: true
    },
    format: {
      type: String,
      enum: Object.values(EXPORT_FORMAT),
      required: true
    },
    status: {
      type: String,
      enum: Object.values(EXPORT_STATUS),
      default: EXPORT_STATUS.QUEUED,
      index: true
    },
    manifest: [manifestItemSchema],
    storageKey: {
      type: String,
      default: null
    },
    fileSizeBytes: {
      type: Number,
      default: 0
    },
    errorCode: {
      type: String,
      default: null
    },
    errorMessage: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const Export = mongoose.model('Export', exportSchema);
