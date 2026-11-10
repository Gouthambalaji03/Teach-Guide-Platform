import mongoose from 'mongoose';
import { MEDIA_VISIBILITY } from '../../../../shared/constants/workflow.js';

const mediaSchema = new mongoose.Schema(
  {
    storageKey: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    originalFilename: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    sizeBytes: {
      type: Number,
      required: true
    },
    altText: {
      type: String,
      default: ''
    },
    caption: {
      type: String,
      default: ''
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    visibility: {
      type: String,
      enum: Object.values(MEDIA_VISIBILITY),
      default: MEDIA_VISIBILITY.PRIVATE,
      index: true
    }
  },
  {
    timestamps: true
  }
);

export const Media = mongoose.model('Media', mediaSchema);
